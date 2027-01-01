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
