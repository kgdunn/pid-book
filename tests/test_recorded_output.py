"""The recorded output: a printed number that no comment echoes cannot change without a failure."""

import json
from pathlib import Path

import check_code_blocks
import pytest
from check_code_blocks import (
    VARIES,
    Block,
    block_key,
    merge_runs,
    recorded_changes,
    run_block,
    unechoed_lines,
)


def test_only_a_line_with_a_number_and_no_echo_is_held() -> None:
    source = "print('a 1.5')\n# a 1.5\nprint('b 2.5')\nprint('no number')"
    assert unechoed_lines(source, "a 1.5\nb 2.5\nno number\n") == ["b 2.5"]


def test_an_echo_may_wrap_over_several_comment_lines() -> None:
    source = "print(d)\n# {'x': 1.0,\n#  'y': 2.0}"
    assert unechoed_lines(source, "{'x': 1.0, 'y': 2.0}\n") == []


@pytest.mark.parametrize(
    ("recorded", "printed"),
    [
        ("RMSEP 7.5", "RMSEP 7.5"),
        ("-0.10691146457363221", "-0.10691146457363298"),  # rounding of the machine
        ("sum 1.776e-15", "sum -8.882e-16"),  # zero, give or take
        (VARIES, "anything 3"),
    ],
)
def test_the_same_result_passes(recorded: str, printed: str) -> None:
    assert recorded_changes([recorded], [printed]) == []


@pytest.mark.parametrize(
    ("recorded", "printed"),
    [
        (["RMSEP 7.5"], ["RMSEP 8.0"]),  # the case that the check was written for
        (["RMSEP 7.5"], ["RMSECV 7.5"]),
        (["a 1", "b 2"], ["a 1"]),
        (None, ["RMSEP 7.5"]),  # printed, and neither echoed nor recorded
    ],
)
def test_another_result_is_reported(recorded: list[str] | None, printed: list[str]) -> None:
    assert recorded_changes(recorded, printed)


def test_the_date_and_time_of_a_model_summary_are_left_out() -> None:
    first = "Date:   Thu, 31 Dec 2026   Prob (F): 0.012\nTime:   07:12:33   AIC: 88.1\n"
    later = "Date:   Fri, 01 Jan 2027   Prob (F): 0.012\nTime:   19:45:01   AIC: 88.1\n"
    assert unechoed_lines("print(s)", first) == unechoed_lines("print(s)", later)


def test_a_block_is_known_by_its_code_and_not_by_its_comments() -> None:
    assert block_key("x = 1  # one\n") == block_key("\n\nx = 1\n")
    assert block_key("x = 1") != block_key("x = 2")


def test_the_key_of_a_block_is_the_same_in_every_version_of_python() -> None:
    assert block_key('f(1, f"{x:#>4}")  # one\n') == "6fa719ed93cd"


def test_a_line_that_differs_between_two_runs_is_not_held() -> None:
    first = {"k": {"starts": "s", "output": ["fixed 1", "random 0.3"]}}
    second = {"k": {"starts": "s", "output": ["fixed 1", "random 0.9"]}}
    assert merge_runs(first, second)["k"]["output"] == ["fixed 1", VARIES]


def test_a_number_that_depends_on_the_processor_is_not_held() -> None:
    runs = [{"k": {"starts": "", "output": ["slope 1.5", f"AIC {aic}"]}} for aic in (-463.6, -463.7, -463.6)]
    assert merge_runs(*runs)["k"]["output"] == ["slope 1.5", VARIES]


def test_a_block_with_random_output_only_may_change_its_number_of_lines() -> None:
    assert recorded_changes([VARIES, VARIES], ["0.1 0.2 0.3"]) == []


def test_a_progress_bar_is_not_output(tmp_path: Path) -> None:
    source = "import sys\nprint('13%| 8/60', file=sys.stderr)\nprint('done')"
    block = Block(path=tmp_path / "page.rst", line=1, kind="code-block", source=source)
    assert run_block(block, {}, strict_output=True).stdout == "done\n"


def test_a_changed_result_fails_the_block(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    page = tmp_path / "chapter" / "page.rst"
    block = Block(path=page, line=1, kind="code-block", source="print('RMSEP', 8.0)")
    monkeypatch.setattr(check_code_blocks, "ROOT", tmp_path)
    monkeypatch.setattr(check_code_blocks, "RECORDED", tmp_path)
    record = {f"chapter/page.rst {block_key(block.source)}": {"starts": "", "output": ["RMSEP 7.5"]}}
    (tmp_path / "chapter.json").write_text(json.dumps(record), encoding="utf-8")
    outcome = run_block(block, {}, strict_output=True)
    assert outcome.status == "failed"
    assert "recorded: RMSEP 7.5" in outcome.detail
    assert "make record-output CHAPTER=chapter" in outcome.detail
    record = {f"chapter/page.rst {block_key(block.source)}": {"starts": "", "output": ["RMSEP 8.0"]}}
    (tmp_path / "chapter.json").write_text(json.dumps(record), encoding="utf-8")
    assert run_block(block, {}, strict_output=True).status == "passed"
