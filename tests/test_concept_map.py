"""The concept map follows its citations when the commit it recorded is not in the history (a squash merge)."""

import importlib.util
import subprocess
from pathlib import Path
from types import ModuleType

import pytest

pytest.importorskip("yaml")
SCRIPT = Path(__file__).resolve().parents[1] / "knowledge-graph" / "build_kg.py"
CITED = "A design is a plan.\nBlocking removes a known disturbance.\n"


def commit(book: Path, message: str) -> None:
    identity = [
        "-c",
        "user.name=test",
        "-c",
        "user.email=test@example.com",
        "-c",
        "commit.gpgsign=false",
    ]
    subprocess.run(["git", "-C", str(book), "add", "-A"], check=True)
    subprocess.run(["git", "-C", str(book), *identity, "commit", "-qm", message], check=True)


@pytest.fixture
def kg(tmp_path: Path) -> ModuleType:
    """The build script, pointed at a small book whose cited lines moved down by three after the map was written."""
    subprocess.run(["git", "init", "-q", str(tmp_path)], check=True)
    (tmp_path / "knowledge-graph").mkdir()
    (tmp_path / "knowledge-graph" / "graph.yaml").write_text(
        "checked_against: none\n", encoding="utf-8"
    )
    (tmp_path / "page.rst").write_text(CITED, encoding="utf-8")
    commit(tmp_path, "the map is written")
    (tmp_path / "page.rst").write_text("One.\nTwo.\nThree.\n" + CITED, encoding="utf-8")
    commit(tmp_path, "three lines are added above the cited ones")
    spec = importlib.util.spec_from_file_location("build_kg", SCRIPT)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    module.BOOK, module.HERE = tmp_path, tmp_path / "knowledge-graph"
    return module


def graph(recorded: str | None) -> dict:
    return {
        "checked_against": recorded,
        "nodes": [{"evidence": "page.rst:1", "quote": "A design is a plan."}],
        "edges": [["blocking", "PREVENTS", "disturbance", "page.rst:2"]],
    }


def test_a_recorded_commit_that_is_gone_falls_back_to_the_last_change_of_the_map(
    kg: ModuleType,
) -> None:
    cited = graph("0" * 40)  # as after a squash merge: no such commit in this history
    moved, recheck, _ = kg.follow_the_book(cited)
    assert (moved, recheck) == (2, [])
    assert cited["nodes"][0]["evidence"] == "page.rst:4"
    assert cited["edges"][0][3] == "page.rst:5"


def test_with_no_commit_at_all_a_term_is_found_by_its_quote(
    kg: ModuleType, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(kg, "start_commit", lambda recorded: None)
    cited = graph(None)
    moved, recheck, _ = kg.follow_the_book(cited)
    assert cited["nodes"][0]["evidence"] == "page.rst:4"
    assert (
        cited["edges"][0][3] == "page.rst:2"
    )  # a link has no quote, so it stays and the build says so
    assert moved == 1
    assert "links were not followed" in recheck[0]
