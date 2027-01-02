"""Interactive tools (my-extensions/interactive.py and _static/js/interactive/).

The HTML edition gets the tool's container around the static figure; every other edition gets
the figure alone. The numbers each tool shows must be those of statsmodels on the same data, and
its data must be those of the script that draws the static figure. What only a browser can show
is in ``tools/check_interactive.mjs``.
"""

import hashlib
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


def test_every_shared_file_has_an_address_with_its_hash(built):
    page = built["html"]
    start = page.index('<script type="importmap">')
    assert start < page.index("js/interactive/loader.js")  # a map after the first module is ignored
    imports = json.loads(page[page.index("{", start) : page.index("</script>", start)])["imports"]
    used = {
        n for f in TOOLS.glob("*.js") for n in re.findall(r'from "\./([\w-]+\.js)"', f.read_text())
    }
    assert {Path(key).name for key in imports} == used
    for key, address in imports.items():
        digest = hashlib.sha256((TOOLS / Path(key).name).read_bytes()).hexdigest()
        assert address == f"{key}?v={digest[:8]}"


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


def figure_script(name: str, chapter: str = "least-squares"):
    """A script of kgdunn/figures, as a module."""
    path = ROOT / "figures" / chapter / name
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


def test_prediction_agrees_with_statsmodels(tmp_path_factory):
    sm = pytest.importorskip("statsmodels.api")
    places = [0.5, 4, 9, 14, 17.1, 19.5]
    code = f"console.log(JSON.stringify({places}.map((x) => [tool.calculate(x), tool.shown(x)])));"
    got = run(tmp_path_factory, "prediction", code)
    fitted = sm.OLS(Y11, sm.add_constant(X11)).fit()
    low, high = fitted.get_prediction(np.column_stack([np.ones(6), places])).conf_int(obs=True).T
    for (m, shown), lo, hi in zip(got, low, high, strict=True):
        assert m["predicted"] - m["proper"] == pytest.approx(lo, abs=0.002)
        assert m["predicted"] + m["proper"] == pytest.approx(hi, abs=0.002)
        # What the tool prints is calculated from rounded numbers, so that a reader can repeat it.
        assert shown["proper"] == pytest.approx(m["proper"], abs=0.004)
        # Two of the three terms, and the naive interval, are the same at every x.
        assert (m["own"], m["level"]) == (1, pytest.approx(1 / 11))
        assert m["naive"] == pytest.approx(2 * np.sqrt(fitted.mse_resid))
    assert got[2][0]["tilt"] == 0  # at the mean of x
    # The numbers of the chapter, calculated by hand at the mean of x.
    assert round(got[2][1]["proper"], 2) == 2.92


def test_plane_agrees_with_statsmodels_without_every_point(tmp_path_factory):
    sm = pytest.importorskip("statsmodels.api")
    got = run(
        tmp_path_factory,
        "plane",
        """console.log(JSON.stringify([tool.R, -0.5, 0].map((r) =>
          ({ r, data: tool.data(r), all: tool.fit(tool.data(r)), refits: tool.refits(r) }))));""",
    )
    text = [[1, 3, 4, 7, 9, 9], [9, 9, 6, 3, 1, 2], [3, 5, 6, 8, 7, 10]]
    added = [[1, 5, 8, 10], [10, 6, 4, 2], [5, 9, 7, 12]]
    rows = np.hstack([text, added]).astype(float)
    np.testing.assert_allclose(got[0]["data"], rows - rows.mean(axis=1, keepdims=True), atol=1e-9)
    for case in got:
        x1, x2, y = np.array(case["data"])
        assert np.corrcoef(x1, x2)[0, 1] == pytest.approx(case["r"], abs=1e-9)
        np.testing.assert_allclose(
            [x1 @ x1, x2 @ x2], 10 * rows[:2].var(axis=1)
        )  # only the correlation changes
        design = sm.add_constant(np.column_stack([x1, x2]))
        for out, mine in enumerate([*case["refits"], case["all"]]):
            keep = np.arange(10) != out  # the last one keeps every point
            fitted = sm.OLS(y[keep], design[keep]).fit()
            np.testing.assert_allclose(
                [mine["level"], mine["b1"], mine["b2"]], fitted.params, atol=1e-9
            )
        np.testing.assert_allclose(
            [case["all"]["b1"], case["all"]["b2"]], [got[0]["all"][b] for b in ("b1", "b2")]
        )
    # The ranges that the alternative text of the figure quotes.
    b1 = [[fit["b1"] for fit in case["refits"]] for case in got]
    assert [f"{min(b):.2f} to {max(b):.2f}" for b in (b1[0], b1[2])] == [
        "0.73 to 1.66",
        "1.04 to 1.25",
    ]


@pytest.fixture(scope="module")
def distillation():
    """The data of the distillation column, as the chapter reads them."""
    pd = pytest.importorskip("pandas")
    name = "distillation-tower.csv"
    local = ROOT / ".cache" / "openmv" / name
    try:
        return pd.read_csv(
            local if local.is_file() else f"https://openmv.net/file/{name}", index_col=0
        )
    except OSError:
        pytest.skip("openmv.net cannot be reached")


def test_heatmap_has_the_correlations_and_the_orders_of_the_text(tmp_path_factory, distillation):
    pytest.importorskip("scipy")
    got = run(
        tmp_path_factory,
        "heatmap",
        """const all = tool.ORDERS[0][1];
        console.log(JSON.stringify({ orders: tool.ORDERS.map(([, order]) => order),
          r: all.map((i) => all.map((j) => tool.correlation(i, j))), values: all.map((i) => tool.values(i)) }));""",
    )
    r, x = distillation.corr().to_numpy(), distillation.to_numpy()
    np.testing.assert_allclose(got["r"], r, atol=6e-7)
    scaled = (x - x.min(axis=0)) / (x.max(axis=0) - x.min(axis=0)) * 255
    np.testing.assert_allclose(np.transpose(got["values"]), scaled, atol=0.5001)

    names = np.array(distillation.columns)
    script = importlib.import_module("heatmap_data")
    assert got["orders"][0] == list(range(27))
    assert got["orders"][1:3] == [script.cluster_order(1 - r), script.cluster_order(1 - abs(r))]
    clustered = list(names[got["orders"][1]])  # what the caption of the figure says
    assert (clustered[0], clustered[23]) == ("InvPressure1", "PressureC1")
    assert set(clustered[3:7]) == {"VapourPressure", "InvTemp1", "InvTemp2", "InvTemp3"}
    outcome = r[list(names).index("VapourPressure")]
    assert np.all(np.diff(outcome[got["orders"][3]]) <= 0)
    assert script.OUT.read_text() == script.module(distillation)


# The chapter on process monitoring.


def test_shewhart_run_lengths_are_those_of_the_text(tmp_path_factory):
    norm = pytest.importorskip("scipy.stats").norm
    got = run(
        tmp_path_factory,
        "shewhart",
        """import { below } from "./tools/probability.js";
        import { mean, seeded } from "./tools/plot.js";
        const uniform = seeded(1), runs = (d) => Array.from({ length: 20000 }, () => tool.run(d, 4, uniform));
        console.log(JSON.stringify({
          area: [-8, -4.5, -3, -1, 0, 0.3, 2, 5].map((z) => [z, below(z)]),
          table: [0.25, 0.5, 0.75, 1, 1.5, 2].map((d) => tool.calculate(d, 4)),
          target: tool.calculate(0, 4), other: tool.calculate(0.5, 9), averages: [1, 1.5].map((d) => mean(runs(d))) }));""",
    )
    for z, area in got["area"]:
        assert area == pytest.approx(norm.cdf(z), rel=3e-7)
    table = [f"{case['printed']:.4f}" for case in got["table"]]
    assert table == "0.9936 0.9772 0.9332 0.8413 0.5000 0.1587".split()  # the text's table
    assert [round(got["table"][i]["length"]) for i in (2, 3)] == [15, 6]  # and its ARL1 values
    assert got["target"]["length"] == pytest.approx(370, abs=1)
    assert got["other"]["beta"] == pytest.approx(norm.cdf(1.5) - norm.cdf(-4.5), abs=1e-6)
    np.testing.assert_allclose(got["averages"], [1 / 0.1587, 2], rtol=0.03)


def test_capability_agrees_with_the_text(tmp_path_factory):
    norm = pytest.importorskip("scipy.stats").norm
    places = [[80, 10], [80, 2.5], [83.75, 2.5], [87, 5], [70, 4]]
    got = run(
        tmp_path_factory,
        "capability",
        f"""console.log(JSON.stringify({places}.map(([m, s]) => {{
          const c = tool.calculate(m, s); return {{ ...c, rate: tool.rate(c.outside) }}; }})));""",
    )
    for (mean, sigma), case in zip(places, got, strict=True):
        assert case["pcr"] == pytest.approx((95 - 65) / (6 * sigma))
        assert case["pcr"] == pytest.approx((case["upper"] + case["lower"]) / 2)
        assert case["cpk"] == pytest.approx(min(95 - mean, mean - 65) / (3 * sigma))
        outside = norm.cdf(65, mean, sigma) + norm.sf(95, mean, sigma)
        assert case["outside"] == pytest.approx(outside, rel=1e-5)
    assert [case["rate"] for case in got[:4]] == [
        "13.4%",
        "0.002 ppm",
        "3.4 ppm",
        "5.5%",
    ]
    assert (got[2]["pcr"], got[2]["cpk"]) == (2, 1.5)


def ewma_run_length(shift: float, lam: float) -> float:
    """The integral equation of the average run length, solved with Gauss-Legendre quadrature."""
    norm = pytest.importorskip("scipy.stats").norm
    nodes, weights = np.polynomial.legendre.leggauss(160)
    limit = 3 * np.sqrt(lam / (2 - lam))
    x, w = limit * nodes, limit * weights

    def kernel(start):
        return norm.pdf((x - (1 - lam) * start) / lam - shift) / lam * w

    lengths = np.linalg.solve(np.eye(160) - np.array([kernel(s) for s in x]), np.ones(160))
    return 1 + kernel(0) @ lengths


def test_three_charts_plot_and_signal_as_the_text_says(tmp_path_factory):
    shifts, lambdas = [0, 0.5, 1, 3], [0.05, 0.1, 0.4, 0.8]
    x = np.random.default_rng(3).normal(20.5, 3, 80).round(1)
    got = run(
        tmp_path_factory,
        "three-charts",
        f"""import {{ runLength }} from "./tools/monitoring.js";
        console.log(JSON.stringify({{ charts: tool.calculate({x.tolist()}, 0.3),
          ewma: {lambdas}.map((l) => {shifts}.map((d) => runLength.ewma(d, l))),
          cusum: [[0.5, 5], [0.2, 5], [0.2, 10]].map(([k, h]) => [0, 0.4].map((d) => runLength.cusum(d, k, h))),
          same: [runLength.ewma(1, 1), runLength.shewhart(1)] }}));""",
    )
    value, up, down, ewma, cusum = 20, 0, 0, [], []
    for new in x:
        value = 0.3 * new + 0.7 * value
        up, down = max(0, up + (new - 20) - 1.5), max(0, down - (new - 20) - 1.5)
        ewma.append(value)
        cusum.append([up, down])
        up, down = (0 if c > 15 else c for c in (up, down))  # starts again after a signal
    np.testing.assert_allclose(got["charts"]["ewma"], ewma)
    np.testing.assert_allclose(got["charts"]["cusum"], cusum, atol=1e-9)
    assert got["charts"]["half"] == pytest.approx(9 * np.sqrt(0.3 / 1.7))
    exact = [[ewma_run_length(d, lam) for d in shifts] for lam in lambdas]
    np.testing.assert_allclose(got["ewma"], exact, rtol=1e-3)
    # The text simulates these with 2000 sequences, so to about 1 / sqrt(2000) = 2%.
    np.testing.assert_allclose(got["cusum"], [[468, 61], [52, 19], [494, 43]], rtol=0.05)
    assert got["same"][0] == got["same"][1]


def test_autocorrelation_agrees_with_a_simulation(tmp_path_factory):
    got = run(
        tmp_path_factory,
        "autocorrelation",
        """import { normal, seeded } from "./tools/plot.js";
        const uniform = seeded(31), shocks = Array.from({ length: 100000 }, () => normal(uniform));
        console.log(JSON.stringify([0, 0.5, 0.9, -0.5, -0.9].map((phi) => tool.longRun(shocks, phi))));""",
    )
    z = np.random.default_rng(1).normal(size=(4000, 5 + 100))  # 4000 short series
    for phi, case in zip((0, 0.5, 0.9, -0.5, -0.9), got, strict=True):
        y = z[:, :1]
        for shock in z.T[1:]:
            y = np.column_stack([y, phi * y[:, -1] + np.sqrt(1 - phi**2) * shock])
        groups = 20 + 3 * y.reshape(-1, 5)
        means, half = groups.mean(axis=1), 3 * groups.std(axis=1, ddof=1).mean() / (0.94 * 5**0.5)
        assert case["actual"] == pytest.approx(means.std(), rel=0.02)
        assert case["half"] == pytest.approx(half, rel=0.01)
        assert case["outside"] == pytest.approx(np.mean(abs(means - 20) > half), abs=0.006)
    # The text finds 0.2%, 9.1% and 53.6% in one series of 20 000 samples.
    np.testing.assert_allclose([c["outside"] for c in got[:3]], [0.002, 0.091, 0.536], atol=0.01)


# The chapter on univariate data analysis.


def test_probabilities_agree_with_scipy(tmp_path_factory):
    stats = pytest.importorskip("scipy.stats")
    places = [(p, df) for p in (0.005, 0.1, 0.9, 0.975, 0.9995) for df in (1, 2, 3, 8, 29)]
    got = run(
        tmp_path_factory,
        "probability",
        f"""console.log(JSON.stringify({{
          t: {[list(v) for v in places]}.map(([p, df]) => tool.inverse(p, (v) => tool.tBelow(v, df))),
          z: {[p for p, _ in places]}.map((p) => tool.inverse(p)) }}));""",
    )
    np.testing.assert_allclose(got["t"], [stats.t.ppf(p, df) for p, df in places], rtol=1e-8)
    np.testing.assert_allclose(got["z"], [stats.norm.ppf(p) for p, _ in places], rtol=1e-5)


def test_histogram_hides_the_two_machines_in_wide_bins(tmp_path_factory):
    got = run(
        tmp_path_factory,
        "histogram",
        """const lines = tool.packages();
        console.log(JSON.stringify({ lines, bins: lines.map((v) => tool.WIDTHS.map((w) => [w, tool.bins(v, w)])) }));""",
    )
    for mass, all_bins in zip(got["lines"], got["bins"], strict=True):
        assert len(mass) == 500
        assert np.mean(mass) == pytest.approx(1100, abs=1)
        assert np.std(mass, ddof=1) == pytest.approx(51, abs=1)
        for width, bins in all_bins:
            low = [edge for edge, _ in bins]
            counts, _ = np.histogram(mass, bins=np.arange(low[0], low[-1] + 1.5 * width, width))
            assert [count for _, count in bins] == [c for c in counts if c]
            assert sum(count for _, count in bins) == 500

    def peaks(line: int, width: int) -> int:
        counts = [0, *(c for _, c in dict(got["bins"][line])[width]), 0]
        smooth = np.convolve(counts, [0.25, 0.5, 0.25], mode="same")
        return sum(smooth[i - 1] < smooth[i] > smooth[i + 1] for i in range(1, len(smooth) - 1))

    assert [peaks(0, 20), peaks(1, 20)] == [1, 2]
    assert [peaks(0, 80), peaks(1, 80)] == [1, 1]
    figure = figure_script("interactive_tool_figures.py", "univariate")
    for mine, drawn in zip(got["lines"], figure.packages(), strict=True):
        np.testing.assert_allclose(mine, drawn)


def test_averages_have_the_distribution_of_theory(tmp_path_factory):
    got = run(
        tmp_path_factory,
        "averages",
        """const dice = [...Object.values(tool.DICE), tool.bias(tool.DICE.fair, 2, 0.5), tool.bias(tool.DICE.two, 0, 0)];
        console.log(JSON.stringify(dice.map((die) => ({ die, cases: [1, 2, 8, 30].map((n) =>
          ({ n, all: tool.totals(die, n), ...tool.calculate(die, n) })) }))));""",
    )
    face = np.arange(1, 7)
    for case in got:
        die = np.array(case["die"])
        assert die.sum() == pytest.approx(1)
        for m in case["cases"]:
            n, total = m["n"], np.array([1.0])
            for _ in range(n):
                total = np.convolve(total, die)
            np.testing.assert_allclose(m["all"], total, atol=1e-12)
            average = 1 + np.arange(len(total)) / n
            sd = np.sqrt(total @ (average - total @ average) ** 2)
            assert m["mean"] == pytest.approx(face @ die) == pytest.approx(total @ average)
            assert m["sd"] / np.sqrt(n) == pytest.approx(
                sd
            )  # the claim: that of one throw / sqrt(n)
            assert m["average"] == pytest.approx(sd, abs=0.011)
    np.testing.assert_allclose(got[3]["die"], [0.1, 0.1, 0.5, 0.1, 0.1, 0.1])
    assert got[4]["die"] == [0, 0, 0, 1, 0, 0]


def test_qq_plot_repeats_the_steps_of_the_text(tmp_path_factory):
    norm = pytest.importorskip("scipy.stats").norm
    got = run(
        tmp_path_factory,
        "qq-plot",
        """const all = tool.samples(), at = Array.from({ length: 1201 }, (_, i) => -6 + i / 50);
        console.log(JSON.stringify(Object.fromEntries(Object.entries(all).map(([name, values]) => {
          const m = tool.calculate(values);
          return [name, { values, ...m, shown: m.points.every((q) => q.actual > tool.FLOOR && q.actual < tool.Y[1]), area: name === "yields" ? 1 : at.reduce((s, v) => s + tool.population(name, m, v) / 50, 0) }];
        }))));""",
    )
    steps = [[round(p[key], 2) for p in got["yields"]["points"]] for key in ("z", "actual")]
    assert steps[0] == [-1.64, -1.04, -0.67, -0.39, -0.13, 0.13, 0.39, 0.67, 1.04, 1.64]
    assert steps[1] == [-1.34, -1.04, -0.98, -0.36, -0.2, -0.14, 0.67, 0.73, 0.82, 1.82]
    assert (round(got["yields"]["mean"], 1), round(got["yields"]["sd"], 2)) == (80.1, 8.35)
    drawn, outside = figure_script("interactive_tool_figures.py", "univariate").samples(), {}
    for name, sample in got.items():
        x, n = np.array(sample["values"]), sample["n"]
        area = (np.arange(1, n + 1) - 0.5) / n
        z, actual = norm.ppf(area), (x - x.mean()) / x.std(ddof=1)
        half = norm.ppf(0.975) / norm.pdf(z) * np.sqrt(area * (1 - area) / n)
        mine = np.array([[p["z"], p["actual"], p["half"]] for p in sample["points"]])
        np.testing.assert_allclose(mine, np.column_stack([z, actual, half]), atol=1e-5)
        assert sample["area"] == pytest.approx(1, abs=0.03)
        assert sample["shown"], f"a point of sample {name} lies outside the plot"
        outside[name] = int((abs(actual - z) > half).sum())
        if name != "yields":
            np.testing.assert_allclose(x, drawn[name])
    assert outside == {"yields": 0, "A": 3, "B": 0, "C": 17, "D": 7}


def test_confidence_intervals_miss_as_often_as_the_level_says(tmp_path_factory):
    stats = pytest.importorskip("scipy.stats")
    got = run(
        tmp_path_factory,
        "confidence",
        """console.log(JSON.stringify({ critical: [90, 95, 99].map((l) => [tool.critical(l, 9), tool.critical(l, 9, true)]),
          runs: [3, 9, 30].map((n) => tool.experiments(n)) }));""",
    )
    for level, (own, known) in zip((90, 95, 99), got["critical"], strict=True):
        p = 0.5 + level / 200
        assert (own, known) == pytest.approx((stats.t.ppf(p, 8), stats.norm.ppf(p)), rel=1e-5)
    first = got["runs"][1][0]
    assert (first["mean"], round(first["sd"], 2)) == (20, 3.81)
    text = [[17.6, 22.4], [17.1, 22.9], [15.7, 24.3]]  # the table of the text
    mine = [[20 + sign * own * first["sd"] / 3 for sign in (-1, 1)] for own, _ in got["critical"]]
    np.testing.assert_allclose(mine, text, atol=0.05)
    for n, runs in zip((3, 9, 30), got["runs"], strict=True):
        mean, sd = (np.array([r[key] for r in runs]) for key in ("mean", "sd"))
        z = abs(mean - 21) / (sd / np.sqrt(n))
        for level in (80, 95, 99):
            expected = 1 - level / 100
            missed = np.mean(z > stats.t.ppf(0.5 + level / 200, n - 1))
            assert abs(missed - expected) < 3 * np.sqrt(expected * (1 - expected) / 1000)
    drawn = figure_script("interactive_tool_figures.py", "univariate").experiments(9)
    np.testing.assert_allclose([[r["mean"], r["sd"]] for r in got["runs"][1]], np.transpose(drawn))


def test_one_at_a_time_makes_the_eight_runs_of_the_text(tmp_path_factory):
    got = run(
        tmp_path_factory,
        "one-at-a-time",
        """const base = { T: 346, S: 1.5 }, grid = [];
        for (let T = 318; T <= 374; T += 2) for (let S = 0; S <= 2; S += 0.1) grid.push([T, S, tool.curved(T, S), tool.simple(T, S)]);
        const { simple, curved } = tool.PROCESSES;
        console.log(JSON.stringify({ base: [tool.curved(346, 1.5), tool.simple(346, 1.5)], best: curved.best, top: simple.best, grid,
          ends: tool.everywhere(), easy: tool.everywhere(tool.simple),
          corners: [[338, 1.25], [354, 1.25], [338, 1.75], [354, 1.75]].map(([T, S]) => tool.curved(T, S)),
          T: tool.experiments(base, "T").runs, S: tool.experiments(base, "S").runs, simple: tool.experiments(base, "T", tool.simple).runs }));""",
    )
    path = [(r["T"], r["S"]) for r in got["T"]]
    assert path == [
        *((354, 1.5), (338, 1.5), (330, 1.5), (322, 1.5)),
        *((330, 1.75), (330, 1.25), (330, 1), (330, 0.75)),
    ]
    # The conversions that the text quotes, and the factorial that it runs on the same reactor.
    assert (round(got["base"][0]), round(got["T"][-1]["y"], 1)) == (63, 69.7)
    assert got["T"][2]["y"] == pytest.approx(67, abs=0.7)
    assert got["corners"] == pytest.approx([69, 60, 64, 53], abs=0.8)
    # "We would have likely landed closer to the optimum", with the substrate first.
    assert max(r["y"] for r in got["S"]) > max(r["y"] for r in got["T"])
    surface = figure_script("doe_chapter_figures.py", "doe").ridge_surface
    t, s, y, easy = np.transpose(got["grid"])
    np.testing.assert_allclose(y, surface(t, s), atol=1e-9)
    t, s = np.meshgrid(np.linspace(317, 375, 581), np.linspace(0, 2, 401))
    assert got["best"]["y"] == pytest.approx(surface(t, s).max(), abs=0.02)
    # The point of the section: no base case in the region where the process runs comes close.
    assert len(got["ends"]) == 2 * 29 * 19
    assert max(got["ends"]) < got["best"]["y"] - 12
    assert np.median(got["ends"]) < got["best"]["y"] - 20
    # The simple process: no interaction, the same conversion at the base case and at the top, the
    # same eight runs from there, and the method finds the top from every base case.
    table = easy.reshape(29, -1)
    parts = table[:, :1] + table[:1, :] - table[0, 0]
    np.testing.assert_allclose(table, parts, atol=1e-9)
    assert got["base"][1] == pytest.approx(got["base"][0], abs=0.1)
    assert got["top"]["y"] == pytest.approx(got["best"]["y"], abs=0.1)
    assert [(r["T"], r["S"]) for r in got["simple"]] == path
    assert max(r["y"] for r in got["simple"]) == pytest.approx(got["top"]["y"])
    assert min(got["easy"]) > got["top"]["y"] - 2


def test_interaction_gives_the_effects_of_the_text(tmp_path_factory):
    got = run(
        tmp_path_factory,
        "interaction",
        """console.log(JSON.stringify(Object.fromEntries(Object.entries(tool.SYSTEMS).map(([k, y]) =>
          [k, { y, ...tool.effects(y), model: tool.coefficients(y), surface: [[-1, -1], [1, -1], [-1, 1], [1, 1], [0.3, -0.6]].map(([t, s]) => tool.model(y)(t, s)) }]))));""",
    )
    sign = np.array([[1, -1, -1, 1], [1, 1, -1, -1], [1, -1, 1, -1], [1, 1, 1, 1]])
    for system in got.values():
        b = np.linalg.solve(sign, system["y"])
        assert (system["main"] / 2, system["interaction"] / 2) == pytest.approx((b[1], b[3]))
        assert system["model"] == pytest.approx(b)
        at = np.array([1, 0.3, -0.6, -0.18])
        np.testing.assert_allclose(system["surface"], [*system["y"], at @ b])
    assert got["small"]["y"] == [77, 79, 81, 89]
    assert [got["small"][k] for k in ("low", "high", "main", "interaction")] == [2, 8, 5, 3]
    assert [got[k]["interaction"] for k in ("flat", "none", "small", "large")] == [0, 0, 3, 6]
    # Only the interaction changes: the main effects are those of the text. In the first system T has none.
    assert [got["flat"][k] for k in ("low", "high", "main")] == [0, 0, 0]
    for name, system in got.items():
        low_low, high_low, low_high, high_high = system["y"]
        assert system["main"] == (0 if name == "flat" else 5)
        assert (low_high + high_high - low_low - high_low) / 2 == 7


def test_half_fraction_adds_the_alias_to_the_coefficient(tmp_path_factory):
    got = run(
        tmp_path_factory,
        "half-fraction",
        """console.log(JSON.stringify({ runs: tool.RUNS, all: ["A", "B", "C", "AB", "AC", "BC", "ABC"].map((k) => tool.coefficient(tool.RUNS, k)),
          half: ["plus", "minus"].map((d) => ["A", "B", "C"].map((k) => tool.coefficient(tool.RUNS.filter(tool.DESIGNS[d]), k))) }));""",
    )
    # The results of the three-factor example, with T as A, C as B and S as C. Its model in the text:
    # 11.25 + 6.25 C + 0.75 T - 7.25 S + 0.25 CT - 6.75 CS - 0.25 TS - 0.25 CTS
    example = {(r["B"], r["A"], r["C"]): r["y"] for r in got["runs"]}
    order = [(c, t, s) for s in (-1, 1) for t in (-1, 1) for c in (-1, 1)]
    assert [example[run] for run in order] == [5, 30, 6, 33, 4, 3, 5, 4]
    a, b, c, ab, ac, bc, abc = got["all"]
    assert got["all"] == [0.75, 6.25, -7.25, 0.25, -0.25, -6.75, -0.25]
    # The aliases that the section lists: A + BC, B + AC and C + AB.
    assert got["half"] == [[a + bc, b + ac, c + ab], [a - bc, b - ac, c - ab]]
    assert got["half"][0][0] == -6


def test_steepest_ascent_gives_the_models_and_the_runs_of_the_text(tmp_path_factory):
    got = run(
        tmp_path_factory,
        "steepest-ascent",
        """console.log(JSON.stringify(Object.fromEntries(Object.entries(tool.PLACES).map(([k, p]) => {
          const { runs, b, arrow, top } = tool.analyse(p), at = (n) => [p.T + n * arrow[0] * p.half[0], p.S + n * arrow[1] * p.half[1]];
          return [k, { runs, b, top, path: [0, 1, 2, 3].map((n) => [...at(n), tool.run(...at(n)), tool.surface(...at(n))]) }];
        }))));""",
    )
    for place in got.values():
        t, s, y = (np.array([r[key] for r in place["runs"]]) for key in ("t", "s", "y"))
        terms = [np.ones_like(t), t, s, t * s, *([t**2, s**2] if len(t) > 4 else [])]
        expected = np.linalg.lstsq(np.column_stack(terms), y, rcond=None)[0]
        np.testing.assert_allclose(place["b"], expected, atol=1e-9)
    assert got["first"]["b"] == pytest.approx([385.5, 55, 134, -3.5])
    assert got["second"]["b"] == pytest.approx([670.25, 13.25, -39.25, -2.25])
    text = [688, 12.99, -39.07, -2.25, -4.19, -12.19]
    assert got["axial"]["b"] == pytest.approx(text, abs=0.006)
    assert [round(p[2]) for p in got["first"]["path"]] == [407, 669, 688, 463]
    assert [round(p[2]) for p in got["second"]["path"][:2]] == [688, 716]
    for place in got.values():  # the runs of the text lie on the surface behind its figures
        for _, _, measured, true in place["path"]:
            assert measured == pytest.approx(true, abs=1.5)
    top = got["axial"]["path"][2]
    assert (round(top[0]), round(top[1], 1)) == (343, 1.6)


def test_mixture_keeps_the_sum_and_the_ratio(tmp_path_factory):
    got = run(
        tmp_path_factory,
        "mixture",
        """const blends = [[0.3, 0.3, 0.4], [0.05, 0.9, 0.05], [0, 0.25, 0.75], [1, 0, 0]];
        console.log(JSON.stringify({ text: tool.rounded(tool.raise(blends[0], 0, 0.5)),
          all: blends.flatMap((b) => [0, 1, 2].flatMap((i) => [0, 0.17, 0.5, 0.99, 1].map((v) => ({ b, i, v, got: tool.raise(b, i, v), shown: tool.rounded(tool.raise(b, i, v)) })))) }));""",
    )
    assert got["text"] == ["0.500", "0.214", "0.286"]
    for case in got["all"]:
        blend, new, i = case["b"], case["got"], case["i"]
        others = [k for k in range(3) if k != i]
        assert new[i] == pytest.approx(case["v"])
        assert sum(new) == pytest.approx(1)
        assert new[others[0]] * blend[others[1]] == pytest.approx(new[others[1]] * blend[others[0]])
        assert round(sum(map(float, case["shown"])), 9) == 1


def test_the_eigenvalues_agree_with_numpy(tmp_path_factory):
    rng = np.random.default_rng(1)
    made = [(m + m.T).tolist() for m in (rng.standard_normal((k, k)) for k in (2, 3, 5, 8))]
    got = run(
        tmp_path_factory,
        "matrix",
        f"console.log(JSON.stringify({json.dumps(made)}.map(tool.eigen)));",
    )
    for matrix, pairs in zip(made, got, strict=True):
        values, vectors = np.linalg.eigh(matrix)
        np.testing.assert_allclose([p["value"] for p in pairs], values[::-1], atol=1e-9)
        np.testing.assert_allclose(
            np.abs([p["vector"] for p in pairs]), np.abs(vectors.T[::-1]), atol=1e-7
        )


def test_first_component_divides_the_variance(tmp_path_factory):
    lines = [[1, 0, 0], [0.6, 0.64, 0.48], [0.48, -0.6, 0.64]]
    got = run(
        tmp_path_factory,
        "first-component",
        f"""import {{ components }} from "./tools/matrix.js";
        const best = components(tool.SWARM).map((c) => c.vector);
        console.log(JSON.stringify({{ x: tool.SWARM, best, one: {json.dumps(lines)}.map((w) => tool.divide([w])),
          first: tool.divide(best.slice(0, 1)), both: tool.divide(best.slice(0, 2)), view: tool.look(0.62, 0.36) }}));""",
    )
    x = np.array(got["x"])
    np.testing.assert_allclose(
        x, figure_script("interactive_tool_figures.py", "pca").swarm(), atol=1e-9
    )
    values, vectors = np.linalg.eigh(np.cov(x.T))
    np.testing.assert_allclose(np.abs(got["best"]), np.abs(vectors.T[::-1]), atol=1e-6)
    assert got["first"]["own"] == pytest.approx([values[2]])
    assert got["both"]["own"] == pytest.approx([values[2], values[1]])
    assert got["both"]["left"] == pytest.approx(values[0])
    for w, part in zip(lines, got["one"], strict=True):
        scores = x @ w
        residuals = x - np.outer(scores, w)
        assert part["own"] == pytest.approx([scores.var(ddof=1)])
        assert part["left"] == pytest.approx((residuals**2).sum() / (len(x) - 1), abs=1e-3)
        assert part["own"][0] < got["first"]["own"][0]
        assert part["total"] == pytest.approx(3, abs=0.005)
    np.testing.assert_allclose(
        np.array(got["view"]) @ np.transpose(got["view"]), np.eye(3), atol=1e-12
    )
    np.testing.assert_allclose(np.cross(got["view"][0], got["view"][1]), got["view"][2], atol=1e-12)


def test_contributions_are_those_of_the_text(tmp_path_factory):
    got = run(
        tmp_path_factory,
        "contributions",
        """const of = (n, a) => tool.terms(tool.observation(n), a);
        console.log(JSON.stringify({ food: tool.FOOD, loadings: tool.MODEL.map((m) => m.vector), values: tool.MODEL.map((m) => m.value),
          t33: of(33, 0), t36: of(36, 0), shown: Array.from({ length: 50 }, (_, i) => [0, 1].map((a) => ({ exact: of(i + 1, a), shown: tool.adding(of(i + 1, a)) }))) }));""",
    )
    food = np.array(got["food"])
    assert food.shape == (50, 5)
    assert food[32].tolist() == [15.5, 3125, 7, 33, 92]
    assert food[35].tolist() == [21.2, 2570, 14, 13, 105]
    np.testing.assert_allclose(food.mean(axis=0), [17.2, 2857.6, 11.52, 20.86, 128.18], atol=0.05)
    assert np.round(got["loadings"][0], 2).tolist() == [0.46, -0.48, 0.53, -0.5, 0.15]
    assert np.round(got["loadings"][1], 2).tolist() == [-0.37, 0.36, 0.2, -0.22, 0.8]
    assert np.round(np.array(got["values"]) / 5, 2).tolist() == [0.61, 0.26]
    np.testing.assert_allclose(got["t33"], [-0.489, -1.028, -1.355, -1.12, -0.178], atol=6e-4)
    assert sum(got["t33"]) == pytest.approx(-4.171, abs=6e-4)
    assert sum(got["t36"]) == pytest.approx(3.6, abs=0.05)
    # What is printed adds up, and is the value within a hundredth.
    for case in (c for pair in got["shown"] for c in pair):
        assert round(sum(case["shown"]), 2) == round(sum(case["exact"]) + 1e-12, 2)
        np.testing.assert_allclose(case["shown"], case["exact"], atol=0.01)


def test_t2_and_spe_agree_with_the_model_of_the_text(tmp_path_factory):
    stats = pytest.importorskip("scipy.stats")
    got = run(
        tmp_path_factory,
        "t2-and-spe",
        "console.log(JSON.stringify({ room: tool.ROOM, model: tool.MODEL, judged: tool.ROOM.map(tool.judge) }));",
    )
    room, model = np.array(got["room"]), got["model"]
    assert room[:2].tolist() == [[295.2, 297.0, 295.8, 296.3], [296.2, 296.4, 296.2, 296.3]]
    x = (room - room.mean(axis=0)) / room.std(axis=0, ddof=1)
    p = np.linalg.svd(x)[2][0]
    p *= np.sign(p.sum())
    t, n = x @ p, len(x)
    spe = np.linalg.norm(x - np.outer(t, p), axis=1)
    np.testing.assert_allclose(model["loading"], p, atol=1e-9)
    np.testing.assert_allclose([j["spe"] for j in got["judged"]], spe, atol=0.0051)
    np.testing.assert_allclose(
        [j["t2"] for j in got["judged"]], (t / t.std(ddof=1)) ** 2, atol=0.01
    )
    assert (spe.argmax() + 1, round(spe.max(), 2)) == (51, 3.44)
    m, v = (spe**2).mean(), (spe**2).var(ddof=1)
    assert np.sqrt(v / (2 * m) * stats.chi2.ppf(0.95, 2 * m**2 / v)) == pytest.approx(
        model["spe"], abs=0.005
    )
    assert (n + 1) / n * stats.f.ppf(0.95, 1, n - 1) == pytest.approx(model["t2"], abs=6e-4)
    # Every thermometer is within 1.5 standard deviations, and yet the observation is above the limit.
    spike = got["judged"][130]
    assert max(map(abs, spike["x"])) < 1.5
    assert spike["spe"] > model["spe"]
    assert spike["t2"] < model["t2"]


def test_pca_and_pls_take_their_directions(tmp_path_factory):
    got = run(
        tmp_path_factory,
        "pca-and-pls",
        "console.log(JSON.stringify({ data: tool.DATA, peaks: tool.PEAKS, at: tool.PEAKS.map((a) => tool.at(a)) }));",
    )
    data = np.array(got["data"])
    np.testing.assert_allclose(
        data, figure_script("interactive_tool_figures.py", "pca").two_predictors(), atol=1e-9
    )
    x, y = data[:, :2], data[:, 2]
    np.testing.assert_allclose(
        np.corrcoef(data.T)[np.triu_indices(3, 1)], [0.6, 0.8, 0.2], atol=0.005
    )
    pca, pls, least = np.linalg.eigh(x.T @ x)[1][:, -1], x.T @ y, np.linalg.solve(x.T @ x, x.T @ y)
    expected = [np.degrees(np.arctan(v[1] / v[0])) for v in (pca, least, pls)]
    np.testing.assert_allclose(got["peaks"], expected, atol=0.51)
    for place in got["at"]:
        scores = x @ place["w"]
        assert place["sd"] == pytest.approx(scores.std(ddof=1))
        assert place["r"] == pytest.approx(np.corrcoef(scores, y)[0, 1])
        assert place["covariance"] == pytest.approx(abs(np.cov(scores, y)[0, 1]))


def test_components_come_from_the_library(tmp_path_factory):
    got = run(
        tmp_path_factory,
        "components",
        """import { NOISE, SETS } from "./tools/components-data.js";
        console.log(JSON.stringify({ NOISE, SETS, true: tool.TRUE, counts: [1, 2].map((way) => NOISE.map((_, i) => tool.counts(i, way))) }));""",
    )
    sets = np.array(got["SETS"])
    assert sets.shape == (6, 20, 3, 7)
    assert (np.diff(sets[:, :, [0, 2]], axis=-1) >= 0).all()  # R2 and the row-wise Q2 never fall
    found = [row[got["true"] - 1] for row in got["counts"][0]]
    assert found == [20, 20, 15, 6, 0, 0]
    assert all(row[-1] == 20 for row in got["counts"][1])
    pytest.importorskip("process_improve")
    spec = importlib.util.spec_from_file_location(
        "make_components_data", ROOT / "tools" / "make_components_data.py"
    )
    script = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(script)
    assert script.NOISE == got["NOISE"]
    for level, seed in ((1, 0), (4, 7)):
        np.testing.assert_allclose(
            script.one((seed, script.NOISE[level])), sets[level, seed], atol=1
        )
