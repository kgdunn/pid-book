"""The echoed-output check: where an echo may sit, what counts as a result, and a zero's sign as noise."""

from pathlib import Path

import pytest
from check_code_blocks import (
    Block,
    expected_output_lines,
    output_mismatches,
    run_block,
    unprinted_results,
)


@pytest.mark.parametrize(
    ("echo", "printed"),
    [
        ("O-PLS orthogonal 0.0", "O-PLS orthogonal -0.0"),
        ("O-PLS orthogonal -0.0", "O-PLS orthogonal 0.0"),
        ("{'logP': 0.5, 'Solubility': 0.0}", "{'logP': 0.5, 'Solubility': -0.0}"),
        ("[ 0.   1.2]", "[-0.   1.2]"),
        ("-0.000", "0.000"),
    ],
)
def test_a_signed_zero_matches_an_unsigned_one(echo: str, printed: str) -> None:
    assert output_mismatches(f"print(x)\n# {echo}", printed + "\n") == []


@pytest.mark.parametrize(
    ("echo", "printed"),
    [
        ("-0.05", "0.05"),
        ("-0.5", "0.5"),
        ("-1.0", "1.0"),
        ("1e-05", "1e05"),
    ],
)
def test_a_signed_nonzero_still_has_to_match(echo: str, printed: str) -> None:
    assert output_mismatches(f"print(x)\n# {echo}", printed + "\n") == [echo]


def test_an_echo_on_the_print_line_is_compared() -> None:
    assert output_mismatches("print(n)  # 21", "21\n") == []
    assert output_mismatches("print(n)  # 22", "21\n") == ["22"]
    assert output_mismatches("print(a,\n      b)  # 1 2", "1 3\n") == ["1 2"]


def test_a_hash_inside_the_printed_text_is_not_an_echo() -> None:
    assert expected_output_lines('print("# 5 runs")') == []


@pytest.mark.parametrize(
    "source",
    [
        "norm.pdf(0)  # 0.3989423",  # a bare expression prints nothing in a script
        "sd = y.std()  # 8.35",
        "pmf(x)\n\n# Output:\n# array([0.0024, 0.0148,\n#        0.0892])",
        "model.conf_int()\n#            0         1\n# const  0.4557  5.5444",
        "corr.round(3)\n# Temp9          -0.918",
        "print(x)\n\n# 1.23",  # the blank line detaches it from the print
    ],
)
def test_a_result_that_no_print_produces_is_reported(source: str) -> None:
    assert unprinted_results(source)


@pytest.mark.parametrize(
    "source",
    [
        "print(x)\n# 1.23",
        "print(x)  # 1.23",
        "for i in range(2):\n    print(i)\n# 0\n# 1",
        "alpha = 0.05  # 95% confidence",
        "fig.show()\n# Step 2",
        "n = 7  # subgroup size (7 boards)",
        "x = 1\n\n# 3 components, fitted on the first 100 rows",
        "def broken(:  # 1.23",
    ],
)
def test_other_comments_are_left_alone(source: str) -> None:
    assert unprinted_results(source) == []


@pytest.mark.parametrize(
    ("script", "problem"),
    [
        ("print(1 + 1)  # 3\n", "expected output not found"),
        ("total = 1 + 1  # 2\n", "no print produces"),
    ],
)
def test_an_included_script_is_held_to_the_same_rules(
    tmp_path: Path, script: str, problem: str
) -> None:
    include = tmp_path / "script.py"
    include.write_text(script, encoding="utf-8")
    block = Block(path=tmp_path / "page.rst", line=1, kind="literalinclude", include=include)
    outcome = run_block(block, {}, strict_output=True)
    assert outcome.status == "failed"
    assert problem in outcome.detail
