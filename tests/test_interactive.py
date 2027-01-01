"""Interactive tools (my-extensions/interactive.py and _static/js/interactive/).

The HTML edition gets the tool's container around the static figure; every other edition gets
the figure alone. The numbers each tool shows must be those of statsmodels on the same data, and
its data must be those of the script that draws the static figure. What only a browser can show
is in ``tools/check_interactive.mjs``.
"""

import importlib
import importlib.util
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np
import pytest
from sphinx.cmd.build import build_main

ROOT = Path(__file__).resolve().parents[1]
TOOLS = ROOT / "_static" / "js" / "interactive"
sys.path.insert(0, str(ROOT))
interactive = importlib.import_module("my-extensions.interactive")

PAGE = """\
Outliers
========

Before.

.. interactive:: influence
   :ask: Where must the "square" point go?

   .. figure:: pic.png
      :alt: Three models

      The caption, for both editions.

After.
"""
PLAIN = "Plain\n=====\n\nNo tool here.\n"


def build(src: Path, out: Path, builder: str, *options: str) -> int:
    return build_main(["-b", builder, "-q", *options, str(src), str(out / builder)])


@pytest.fixture(scope="module")
def source(tmp_path_factory) -> Path:
    src = tmp_path_factory.mktemp("src")
    (src / "conf.py").write_text(
        f"import sys\nsys.path.insert(0, {str(ROOT)!r})\n"
        "extensions = ['my-extensions.interactive']\n"
        f"html_static_path = [{str(ROOT / '_static')!r}]\n"
        "latex_documents = [('index', 'book.tex', 'Book', 'Author', 'manual')]\n"
    )
    (src / "index.rst").write_text(PAGE + "\n.. toctree::\n\n   plain\n")
    (src / "plain.rst").write_text(PLAIN)
    shutil.copy(ROOT / "_static" / "hero.png", src / "pic.png")
    return src


@pytest.fixture(scope="module")
def built(source, tmp_path_factory) -> dict[str, str]:
    """The page as HTML, LaTeX and text, and the HTML of a page without a tool."""
    out = tmp_path_factory.mktemp("out")
    for builder in ("html", "latex", "text"):
        assert build(source, out, builder, "-W") == 0, builder
    files = {
        "html": "html/index.html",
        "plain": "html/plain.html",
        "latex": "latex/book.tex",
        "text": "text/index.txt",
    }
    return {name: (out / path).read_text(encoding="utf-8") for name, path in files.items()}


def test_html_holds_the_figure_in_the_tools_container(built):
    box = re.search(r'<div class="pid-interactive".*?</figure>\s*</div>', built["html"], re.S)
    assert box, "no container around the figure"
    assert 'data-tool="influence"' in box[0]
    assert re.search(r'data-script="influence\.js\?v=[0-9a-f]{8}"', box[0])
    assert 'data-ask="Where must the &quot;square&quot; point go?"' in box[0]
    assert "The caption, for both editions." in box[0]


@pytest.mark.parametrize("edition", ["latex", "text"])
def test_other_editions_get_the_figure_and_no_question(built, edition):
    assert "The caption, for both editions." in built[edition]
    assert "point go?" not in built[edition]
    assert "influence" not in built[edition]


def test_only_a_page_with_a_tool_loads_the_scripts(built):
    for asset in ("js/interactive/loader.js", "css/interactive.css"):
        assert asset in built["html"]
        assert asset not in built["plain"]


def test_a_tool_without_a_script_is_a_warning(source, tmp_path):
    src = tmp_path / "src"
    shutil.copytree(source, src)
    (src / "index.rst").write_text(PAGE.replace(":: influence", ":: no-such-tool"))
    (src / "plain.rst").unlink()
    assert build(src, tmp_path, "html", "-W") != 0
    assert build(src, tmp_path, "text") == 0
    assert "The caption" in (tmp_path / "text" / "index.txt").read_text(encoding="utf-8")


def test_tools_load_nothing_from_another_site():
    for path in TOOLS.glob("*.js"):
        code = re.sub(r"//.*", "", path.read_text(encoding="utf-8"))
        assert not re.search(r"https?:|fetch\(|XMLHttpRequest|sendBeacon", code), path.name


# ------------------------------------------------------------ the numbers of each tool


def node(tmp_path: Path, code: str):
    """Run a module that imports the tools, and return what it prints as JSON."""
    if shutil.which("node") is None:
        pytest.skip("Node.js is not installed")
    shutil.copytree(TOOLS, tmp_path / "tools")
    (tmp_path / "package.json").write_text('{"type": "module"}')
    (tmp_path / "run.js").write_text(code)
    done = subprocess.run(["node", "run.js"], cwd=tmp_path, capture_output=True, text=True)
    assert done.returncode == 0, done.stderr
    return json.loads(done.stdout)


def figure_script(name: str):
    """A script of kgdunn/figures, as a module."""
    path = ROOT / "figures" / "least-squares" / name
    if not path.is_file():
        pytest.skip("the figures repository is not linked as figures/")
    pytest.importorskip("matplotlib")
    spec = importlib.util.spec_from_file_location(path.stem, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


@pytest.fixture(scope="module")
def influence(tmp_path_factory) -> dict:
    """Every point of models A, B and C, and of the 11-point example, through calculate()."""
    return node(
        tmp_path_factory.mktemp("influence"),
        """
        import { X, Y, MODELS, calculate } from "./tools/influence.js";
        const sets = Object.entries(MODELS).map(([m, [x, y]]) => [m, [[...X, x], [...Y, y]]]);
        sets.push(["Anscombe", [[10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5],
          [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68]]]);
        console.log(JSON.stringify(Object.fromEntries(sets.map(([m, [x, y]]) => [m, { x, y, points: x.map((_, i) => {
          const { line, without, leverage, discrepancy, influence, limits } = calculate(x, y, i);
          return { line: [line.intercept, line.slope], without: [without.intercept, without.slope],
            leverage, discrepancy, influence, limits };
        }) }]))));
        """,
    )


@pytest.mark.parametrize("model", ["A", "B", "C", "Anscombe"])
def test_influence_agrees_with_statsmodels(influence, model):
    sm = pytest.importorskip("statsmodels.api")
    x, y = (np.array(influence[model][key]) for key in "xy")
    points = influence[model]["points"]
    fitted = sm.OLS(y, sm.add_constant(x)).fit()
    reference = fitted.get_influence()
    close = {"rtol": 1e-6, "atol": 1e-12}  # to 6 significant figures
    for name, values in {
        "leverage": reference.hat_matrix_diag,
        "discrepancy": reference.resid_studentized_external,
        "influence": reference.cooks_distance[0],
    }.items():
        np.testing.assert_allclose([p[name] for p in points], values, err_msg=name, **close)
    np.testing.assert_allclose(points[0]["line"], fitted.params, **close)
    without = [fitted.params - change for change in reference.dfbeta]
    np.testing.assert_allclose([p["without"] for p in points], without, rtol=1e-6, atol=1e-9)
    n = len(x)
    limits = {"leverage": 4 / n, "discrepancy": 2, "influence": 4 / (n - 2)}
    assert points[0]["limits"] == pytest.approx(limits)


def test_leverage_depends_on_x_alone(influence):
    b, c = (influence[model]["points"][-1] for model in "BC")
    assert b["leverage"] == c["leverage"]
    assert b["discrepancy"] != c["discrepancy"]


def test_influence_has_the_data_of_the_static_figure(influence):
    figures = figure_script("anscombe_outlier_figures.py")
    for model, (x, y) in zip("ABC", figures._abc_models(figures._pick_seed()), strict=True):
        np.testing.assert_allclose(influence[model]["x"], x, atol=6e-5)
        np.testing.assert_allclose(influence[model]["y"], y, atol=6e-5)


def test_the_text_finds_the_most_influential_point_of_model_c(influence):
    """The text asks the reader to find the point of model C with more influence than the square one."""
    points = influence["C"]["points"]
    largest = max(range(len(points)), key=lambda i: points[i]["influence"])
    assert largest != len(points) - 1
    assert influence["C"]["x"][largest] == pytest.approx(0.70, abs=0.005)
    assert points[largest]["influence"] == pytest.approx(0.12, abs=0.005)


def run(tmp_path_factory, name: str, code: str):
    return node(
        tmp_path_factory.mktemp(name), f'import * as tool from "./tools/{name}.js";\n{code}'
    )


T = np.array([273, 285, 297, 309, 321, 333, 345, 357, 369, 381], dtype=float)
CYLINDER = {
    "pressure": [1600, 1670, 1730, 1830, 1880, 1920, 2000, 2100, 2170, 2200],
    "humidity": [42, 48, 45, 49, 41, 46, 48, 48, 45, 49],
}
X11 = np.array([10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5], dtype=float)
Y11 = np.array([8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68])


def test_covariance_agrees_with_numpy_in_every_unit(tmp_path_factory):
    got = run(
        tmp_path_factory,
        "covariance",
        """console.log(JSON.stringify(Object.fromEntries(Object.entries(tool.SETS).map(([s, { y }]) =>
          [s, { y, units: Object.fromEntries(Object.entries(tool.UNITS).map(([u, { per, of }]) =>
            [u, { x: tool.T.map(of), per, ...tool.calculate(tool.T, y) }])) }]))));""",
    )
    for name, y in CYLINDER.items():
        assert got[name]["y"] == y
        for unit, m in got[name]["units"].items():
            # The tool keeps its points in K and multiplies the areas by K per unit.
            assert m["covariance"] * m["per"] == pytest.approx(np.cov(m["x"], y)[0, 1]), unit
            assert m["r"] == pytest.approx(np.corrcoef(m["x"], y)[0, 1]), unit
            assert (m["blue"] - m["orange"]) / m["most"] == pytest.approx(m["r"])
    assert got["pressure"]["units"]["K"]["covariance"] == pytest.approx(7533.33, abs=0.005)
    assert got["pressure"]["units"]["K"]["orange"] == 0


@pytest.fixture(scope="module")
def correlation(tmp_path_factory) -> list:
    code = "console.log(JSON.stringify(tool.SETS.map((s) => ({ ...s, ...tool.calculate(s.x, s.y) }))));"
    return run(tmp_path_factory, "correlation", code)


def test_correlation_agrees_with_numpy(correlation):
    assert [round(m["r"], 3) for m in correlation] == [-0.912, -0.144, 0.523, -0.05]  # the figure
    for m in correlation:
        assert m["r"] == pytest.approx(np.corrcoef(m["x"], m["y"])[0, 1])
        assert m["covariance"] == pytest.approx(np.cov(m["x"], m["y"])[0, 1])
        low, high = np.array([m["range"]["x"], m["range"]["y"]]).T
        assert np.all((np.array([m["x"], m["y"]]).T > low) & (np.array([m["x"], m["y"]]).T < high))


def test_one_point_can_halve_the_third_correlation(correlation):
    """The question above the tool can be answered on its plot."""
    m = correlation[2]
    x, y = np.array(m["x"]), np.array(m["y"])
    corner = m["range"]["x"][1] - 1, m["range"]["y"][0] + 1
    best = min(
        np.corrcoef(np.where(k, corner[0], x), np.where(k, corner[1], y))[0, 1]
        for k in np.eye(len(x), dtype=bool)
    )
    assert 0 < best < m["r"] / 2


def test_correlation_has_the_data_of_the_static_figure(correlation):
    figures = figure_script("regression_diagnostics_figures.py")
    for m, (x, y, _) in zip(correlation, figures.correlation_panels(), strict=True):
        np.testing.assert_allclose(m["x"], x, atol=6e-4)
        np.testing.assert_allclose(m["y"], y, atol=6e-4)


def test_the_two_parts_of_the_variance_add_up_at_two_slopes_only(tmp_path_factory):
    slopes = [-0.15, 0, 0.3, 0.5000909090909091, 0.7]
    code = f"console.log(JSON.stringify({slopes}.map((s) => tool.calculate(s))));"
    got = run(tmp_path_factory, "variance", code)
    for slope, m in zip(slopes, got, strict=True):
        line = Y11.mean() + slope * (X11 - X11.mean())
        assert m["regss"] == pytest.approx(np.sum((line - Y11.mean()) ** 2), abs=1e-9)
        assert m["rss"] == pytest.approx(np.sum((Y11 - line) ** 2))
        assert m["tss"] == pytest.approx(41.27, abs=0.005)
        assert m["best"] == pytest.approx(np.polyfit(X11, Y11, 1)[0])
    gaps = [m["regss"] + m["rss"] - m["tss"] for m in got]
    assert [abs(gap) < 1e-6 for gap in gaps] == [False, True, False, True, False]


def test_r_squared_moves_with_the_spread_and_the_standard_error_does_not(tmp_path_factory):
    got = run(
        tmp_path_factory,
        "r-squared",
        """const at = [[10, 1], [5, 1], [3, 1], [10, 2], [10, 2.8]];
        console.log(JSON.stringify({ X: tool.X, Y: tool.Y, at: at.map(([h, e]) => tool.calculate(h, e)) }));""",
    )
    # The first panel of the book's four, as the code of the chapter draws it.
    rng = np.random.default_rng(225)
    x = rng.uniform(0, 20, 40)
    errors = rng.normal(0, 1, 40)
    residuals = errors - np.polyval(np.polyfit(x, errors, 1), x)
    np.testing.assert_allclose(got["X"], x, atol=6e-4)
    y = 5 + x + errors / np.sqrt(residuals @ residuals / 38)
    np.testing.assert_allclose(got["Y"], y, atol=1e-3)
    for m in got["at"]:
        assert m["r2"] == pytest.approx(np.corrcoef(m["x"], m["y"])[0, 1] ** 2)
    assert [round(m["se"], 6) for m in got["at"]] == [1, 1, 1, 2, 2.8]
    wide, narrow, narrower, noisy, noisier = (m["r2"] for m in got["at"])
    assert wide == pytest.approx(0.97, abs=0.005)
    assert narrower < 0.9 < wide and noisier < 0.9 < wide  # both ways pass 0.90
    assert narrow < wide and noisy < wide


def bowl_value(objective: str, b0, b1, y):
    """The book's objective functions, for grids of b0 and b1."""
    errors = y[:, None, None] - b0 - b1 * X11[:, None, None]
    return {
        "squares": np.sum(errors**2, axis=0),
        "quartic": np.sum(errors**4, axis=0),
        "perpendicular": np.sum(np.abs(errors), axis=0) / np.sqrt(1 + b1**2),
        "absolute": np.sum(np.abs(errors), axis=0),
        "median": np.median(errors**2, axis=0),
    }[objective]


@pytest.fixture(scope="module")
def bowl(tmp_path_factory) -> dict:
    """Each objective's best line and its value, for the data of the book and for one large outlier each way."""
    code = """const moved = (i, to) => tool.Y.map((v, k) => (k === i ? to : v));
    const sets = { book: tool.Y, low: moved(2, 2), lever: moved(5, 2), high: moved(7, 15) };
    console.log(JSON.stringify(Object.fromEntries(Object.entries(sets).map(([name, y]) =>
      [name, { y, best: Object.fromEntries(Object.keys(tool.OBJECTIVES).map((o) => {
        const line = tool.best(o, y); return [o, [...line, tool.value(o, ...line, y)]]; })) }]))));"""
    return run(tmp_path_factory, "bowl", code)


def test_every_best_line_of_the_bowl_is_the_lowest(bowl):
    sm = pytest.importorskip("statsmodels.api")
    optimize = pytest.importorskip("scipy.optimize")
    b0, b1 = np.meshgrid(np.linspace(-15, 25, 401), np.linspace(-1.5, 2, 351))
    design = sm.add_constant(X11)
    for name, case in bowl.items():
        y = np.array(case["y"])
        np.testing.assert_allclose(case["best"]["squares"][:2], sm.OLS(y, design).fit().params)
        absolute = sm.QuantReg(y, design).fit(0.5).params
        lowest = np.sum(np.abs(y - design @ absolute))
        assert case["best"]["absolute"][2] == pytest.approx(lowest, abs=1e-4), name
        for objective, (a, b, value) in case["best"].items():
            grid = bowl_value(objective, b0, b1, y)
            assert value == pytest.approx(
                bowl_value(objective, np.array([[a]]), np.array([[b]]), y)[0, 0]
            )
            assert value <= grid.min() + 1e-9, (name, objective)
            # The lowest places of the grid, polished, do not get below it either.
            for k in np.argsort(grid, axis=None)[:20:4]:
                start = [b0.flat[k], b1.flat[k]]
                polished = optimize.minimize(
                    lambda p, o=objective, y=y: bowl_value(o, p[0], np.array([[p[1]]]), y)[0, 0],
                    start,
                    method="Nelder-Mead",
                )
                assert value <= polished.fun + 1e-9, (name, objective)


def test_the_outlier_button_moves_the_lines_of_the_two_sums_of_powers(bowl):
    """The question above the tool: which best lines move?"""

    def move(name, objective):
        line, other = (
            np.polyval(bowl[k]["best"][objective][1::-1], [4, 14]) for k in ("book", name)
        )
        return np.max(np.abs(line - other))

    assert move("low", "quartic") > move("low", "squares") > 1.5
    assert [move("low", o) for o in ("perpendicular", "absolute", "median")] == pytest.approx(
        [0, 0, 0]
    )
    # It depends on the point: at x = 14, in the half of the data that it fits, the median moves too.
    assert move("lever", "median") > 1.5


def test_repeated_experiments_have_the_coverage_and_the_spread_of_theory(tmp_path_factory):
    got = run(
        tmp_path_factory,
        "repeats",
        """import { seeded } from "./tools/plot.js";
        console.log(JSON.stringify([[11, 5], [40, 5], [11, 7.5], [5, 2]].map(([n, half]) => {
          const x = tool.places(n, half), uniform = seeded(1), times = 10000;
          let held = 0, slope = 0, square = 0, width = 0;
          for (let k = 0; k < times; k++) {
            const m = tool.calculate(x, uniform);
            held += m.holds; slope += m.slope; square += m.slope ** 2; width += (m.high - m.low) / 2;
          }
          return { x, held: held / times, sd: Math.sqrt(square / times - (slope / times) ** 2), width: width / times };
        })));""",
    )
    for m in got:
        x = np.array(m["x"])
        assert m["held"] == pytest.approx(0.95, abs=0.01)
        assert m["sd"] == pytest.approx(1.237 / np.sqrt(np.sum((x - x.mean()) ** 2)), rel=0.03)
    book, more, wider, _ = (m["width"] for m in got)
    assert sorted(got[0]["x"]) == list(range(4, 15))
    assert more < book and wider < book


def test_prediction_agrees_with_statsmodels_and_theory(tmp_path_factory):
    sm = pytest.importorskip("statsmodels.api")
    stats = pytest.importorskip("scipy.stats")
    places = [9, 14, 16.6, 19]
    got = run(
        tmp_path_factory,
        "prediction",
        f"""const all = tool.simulate(20000);
        console.log(JSON.stringify({places}.map((x) => ({{ ...tool.calculate(x), held: tool.held(all, x) }}))));""",
    )
    fitted = sm.OLS(Y11, sm.add_constant(X11)).fit()
    low, high = fitted.get_prediction(np.column_stack([np.ones(4), places])).conf_int(obs=True).T
    for m, lo, hi in zip(got, low, high, strict=True):
        assert m["predicted"] - m["proper"] == pytest.approx(lo, abs=0.002)
        assert m["predicted"] + m["proper"] == pytest.approx(hi, abs=0.002)
        variance = m["own"] + m["level"] + m["tilt"]
        assert variance * fitted.mse_resid == pytest.approx((m["proper"] / 2.2622) ** 2, rel=1e-3)
        assert m["held"]["proper"] == pytest.approx(0.95, abs=0.01)
        naive = 1 - 2 * stats.t.sf(2 / np.sqrt(variance), 9)
        assert m["held"]["naive"] == pytest.approx(naive, abs=0.01)
    assert [round(m["held"]["naive"], 2) for m in got] == [0.91, 0.88, 0.85, 0.81]


def test_plane_agrees_with_statsmodels_at_every_correlation(tmp_path_factory):
    sm = pytest.importorskip("statsmodels.api")
    stats = pytest.importorskip("scipy.stats")
    got = run(
        tmp_path_factory,
        "plane",
        """console.log(JSON.stringify([tool.R, -0.5, 0, 0.9].map((r) => { const m = tool.calculate(r);
          return { ...m, asked: r, A: m.ss(tool.PAIRS.A), B: m.ss(tool.PAIRS.B) }; })));""",
    )
    book = got[0]
    np.testing.assert_allclose(np.array(book["x1"]) + 5.5, [1, 3, 4, 7, 9, 9])
    np.testing.assert_allclose(np.array(book["x2"]) + 5, [9, 9, 6, 3, 1, 2])
    np.testing.assert_allclose(np.array(book["y"]) + 6.5, [3, 5, 6, 8, 7, 10])
    for m in got:
        x = np.column_stack([m["x1"], m["x2"]])
        assert np.corrcoef(x.T)[0, 1] == pytest.approx(m["asked"], abs=1e-9)
        fitted = sm.OLS(m["y"], sm.add_constant(x)).fit()
        np.testing.assert_allclose(m["best"], fitted.params[1:], rtol=1e-9)
        np.testing.assert_allclose(m["se"], fitted.bse[1:], rtol=1e-9)
        interval = fitted.conf_int()[1:]
        np.testing.assert_allclose(m["half"], (interval[:, 1] - interval[:, 0]) / 2, rtol=1e-5)
        edge = fitted.ssr + 2 * fitted.mse_resid * stats.f.ppf(0.95, 2, 3)
        assert m["region"] == pytest.approx(edge, rel=1e-5)
        # Only the correlation changes: the spread of x2, the slopes and the errors stay.
        assert np.linalg.norm(m["x2"]) == pytest.approx(np.sqrt(62))
        np.testing.assert_allclose(m["best"], book["best"], rtol=1e-9)
        assert m["lowest"] == pytest.approx(book["lowest"])
        ratio = (m["se"][0] / got[2]["se"][0]) ** 2
        assert m["inflation"] == pytest.approx(ratio)
    # Pair A is outside the joint region and pair B inside it, as the text says.
    assert [round(book[pair], 2) for pair in "AB"] == [163.5, 31.5]
    assert book["B"] < book["region"] < book["A"]
