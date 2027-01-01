#!/usr/bin/env python3
"""Execute every Python case in the book against the installed ``process_improve``.

The book demonstrates its computations with the ``process-improve`` package. This
script is the contract that keeps the two in step: it extracts every
``.. code-block:: python`` and every ``.. literalinclude::`` of a ``.py`` file,
orders them by each chapter's toctree, and executes them.

Execution model
---------------
* One chapter is one unit. Its blocks share a namespace and run in reading
  order, because sections continue each other (a model fitted in one section is
  reused in the next). A chapter therefore has to read top-to-bottom as a single
  linear script, which is also what a reader pasting the code expects.
* A ``literalinclude`` script is part of the chapter too: the text refers to
  what it defines ("the ``boards`` frame loaded above"), so it runs in the same
  namespace. Its working directory is a temporary folder, so any file it writes
  lands outside the repository.
* Each chapter runs in its own subprocess, so process-wide state one chapter
  sets (a pandas plotting backend, a random seed, matplotlib rcParams) cannot
  leak into the next. Within a chapter that state is kept on purpose: it is what
  a reader who follows the chapter has.
* Blocks are compiled with the RST path as filename and the true line offset, so
  tracebacks and warnings point at the line in the book source.
* Plotting is headless: matplotlib uses the Agg backend and ``Figure.show`` is a
  no-op for both matplotlib and plotly.
* Data sets read from ``openmv.net`` are fetched once into a cache directory
  (``.cache/openmv`` by default, override with ``PID_BOOK_DATA_CACHE``) and read
  from disk afterwards. That covers both ``pd.read_csv`` on an openmv.net URL and
  process-improve's own loaders (``load_sbr``, ``load_fmc``, ``load_dupont``).
* A ``DeprecationWarning``, or any warning class defined by ``process_improve``
  (for example ``SpecificationWarning``), that points at the book's own code
  fails the block. Warnings raised deep inside third-party code are not
  attributed to the book and do not fail it. ``FutureWarning`` pointing at the
  book is reported as a notice.
* A comment that echoes a ``print`` result (the book's idiom, e.g.
  ``# [0.255, 0.367, ...]``), on the lines right after the ``print`` or at the end
  of its own line, is compared with the captured output.
* A result in a comment that no ``print`` produces (``norm.pdf(0)  # 0.3989``, or an
  array under a bare expression) is reported: a script prints nothing there, so no
  run can check the number.
* A printed line that holds a number and that no comment echoes is compared with a
  recorded copy in ``tests/recorded-output/<chapter>.json``, so that a new release of
  the library cannot change a result without a failure. ``make record-output`` writes
  the copy. It runs the chapter twice, and leaves out a line that differs between the
  two runs (an unseeded random number).
* These three findings are advisory unless ``--strict-output`` is given.

Markers
-------
An RST comment on the line before a directive (blank lines allowed between)
changes how that one block is handled::

    .. code-check: skip <reason>            illustrative fragment; never executed
    .. code-check: requires <module ...>    run only when the module(s) import
    .. code-check: allow-warnings <reason>  attributed warnings do not fail it

The same three, written ``.. code-check-file:``, apply to every block in the file.
That is the right granularity when one block's dependency decides the whole file:
the blocks share a namespace, so a file whose first block cannot run has nothing
later to run either. A per-block marker still wins for the block it sits above.

Usage
-----
::

    python tools/check_code_blocks.py                      # every chapter
    python tools/check_code_blocks.py --chapter least-squares-modelling
    python tools/check_code_blocks.py --file least-squares-modelling/enrichment-topics.rst
    python tools/check_code_blocks.py --list
    python tools/check_code_blocks.py --strict-output -v
    python tools/check_code_blocks.py --record --chapter least-squares-modelling

Exit status is 1 when any block fails. ``tests/test_book_code.py`` wraps the
same runner for pytest (one test per chapter, so ``pytest -n auto`` runs the
chapters in parallel).
"""

from __future__ import annotations

import argparse
import ast
import contextlib
import dataclasses
import hashlib
import importlib.util
import io
import json
import math
import os
import re
import sys
import tempfile
import textwrap
import time
import tokenize
import traceback
import urllib.request
import warnings
from collections.abc import Iterable
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONTENTS = ROOT / "contents.rst"
CACHE_DIR = Path(os.environ.get("PID_BOOK_DATA_CACHE", ROOT / ".cache" / "openmv"))

# Directories that hold RST but are not book content.
EXCLUDED_DIRS = {"_build", "_static", "_templates", "docs", "figures", ".venv", ".git", "other", "temp", "DELETE"}

MARKER_RE = re.compile(r"^\s*\.\.\s+code-check:\s*(?P<kind>skip|requires|allow-warnings)\b\s*(?P<arg>.*?)\s*$")
FILE_MARKER_RE = re.compile(
    r"^\s*\.\.\s+code-check-file:\s*(?P<kind>skip|requires|allow-warnings)\b\s*(?P<arg>.*?)\s*$"
)
CODE_BLOCK_RE = re.compile(r"^\s*\.\.\s+code-block::\s*python\s*$")
LITERALINCLUDE_RE = re.compile(r"^\s*\.\.\s+literalinclude::\s*(?P<target>\S+)\s*$")
OPTION_RE = re.compile(r"^\s*:(?P<name>[\w-]+):\s*(?P<value>.*?)\s*$")
TOCTREE_RE = re.compile(r"^\s*\.\.\s+toctree::")
TOCTREE_TARGET_RE = re.compile(r"^.*<(?P<target>[^>]+)>\s*$")
OPENMV_RE = re.compile(r"^https?://openmv\.net/file/(?P<name>[^/?#]+)$")


# --------------------------------------------------------------------------- data model
@dataclasses.dataclass
class Block:
    """One executable case from the book."""

    path: Path  # the RST file the case appears in
    line: int  # 1-based line of the first source line (or of the directive, for includes)
    kind: str  # "code-block" or "literalinclude"
    source: str = ""
    marker: str | None = None
    marker_arg: str = ""
    include: Path | None = None  # resolved script path for literalinclude

    @property
    def label(self) -> str:
        rel = _relative(self.path)
        if self.kind == "literalinclude" and self.include is not None:
            return f"{rel}:{self.line} -> {_relative(self.include)}"
        return f"{rel}:{self.line}"


@dataclasses.dataclass
class Unit:
    """A chapter: an ordered list of RST files sharing one namespace."""

    name: str
    files: list[Path]
    blocks: list[Block]


@dataclasses.dataclass
class Outcome:
    block: Block
    status: str  # "passed", "skipped", "failed"
    detail: str = ""
    stdout: str = ""
    seconds: float = 0.0
    notices: list[str] = dataclasses.field(default_factory=list)
    output_mismatches: list[str] = dataclasses.field(default_factory=list)
    unprinted: list[str] = dataclasses.field(default_factory=list)
    unrecorded: list[str] = dataclasses.field(default_factory=list)


def _relative(path: Path) -> str:
    try:
        return str(path.resolve().relative_to(ROOT.resolve()))
    except ValueError:
        return str(path)


def _indent_width(line: str) -> int:
    """Indentation in columns, with tabs expanded the way docutils does (8)."""
    expanded = line.expandtabs(8)
    return len(expanded) - len(expanded.lstrip(" "))


# --------------------------------------------------------------------------- extraction
def _marker_before(lines: list[str], idx: int) -> tuple[str | None, str]:
    k = idx - 1
    while k >= 0 and not lines[k].strip():
        k -= 1
    if k >= 0:
        m = MARKER_RE.match(lines[k])
        if m:
            return m["kind"], m["arg"]
    return None, ""


def _file_marker(lines: list[str]) -> tuple[str | None, str]:
    """A ``.. code-check-file:`` directive applies to every block in the file.

    Use it when one block's dependency decides the whole file: the blocks share a
    namespace, so a file whose first block cannot run has nothing later to run either.
    A per-block ``.. code-check:`` marker still wins for the block it sits above.
    """
    for line in lines:
        m = FILE_MARKER_RE.match(line)
        if m:
            return m["kind"], m["arg"]
    return None, ""


def _resolve_include(rst_path: Path, target: str) -> Path:
    if target.startswith("/"):
        return (ROOT / target.lstrip("/")).resolve()
    return (rst_path.parent / target).resolve()


def extract_blocks(rst_path: Path) -> list[Block]:
    """Return the Python cases in one RST file, in document order."""
    lines = rst_path.read_text(encoding="utf-8").splitlines()
    n = len(lines)
    file_marker, file_marker_arg = _file_marker(lines)
    blocks: list[Block] = []
    i = 0
    while i < n:
        line = lines[i]
        m_code = CODE_BLOCK_RE.match(line)
        m_inc = LITERALINCLUDE_RE.match(line)
        if not (m_code or m_inc):
            i += 1
            continue
        directive_indent = _indent_width(line)
        marker, marker_arg = _marker_before(lines, i)
        if marker is None:
            marker, marker_arg = file_marker, file_marker_arg

        # Directive options (":emphasize-lines: 3", ":lines: 1-10", ...).
        j = i + 1
        while j < n and lines[j].strip() and _indent_width(lines[j]) > directive_indent and OPTION_RE.match(lines[j]):
            j += 1

        if m_inc:
            target = m_inc["target"]
            if target.endswith(".py"):
                blocks.append(
                    Block(
                        path=rst_path,
                        line=i + 1,
                        kind="literalinclude",
                        marker=marker,
                        marker_arg=marker_arg,
                        include=_resolve_include(rst_path, target),
                    )
                )
            i = j
            continue

        # Body: after the blank line(s), every line indented deeper than the
        # directive belongs to the block; blank lines inside are kept.
        while j < n and not lines[j].strip():
            j += 1
        body_start = j
        body: list[str] = []
        while j < n:
            cur = lines[j]
            if not cur.strip():
                body.append("")
                j += 1
                continue
            if _indent_width(cur) <= directive_indent:
                break
            body.append(cur.expandtabs(8))
            j += 1
        while body and not body[-1].strip():
            body.pop()
        source = textwrap.dedent("\n".join(body)) + "\n"
        blocks.append(
            Block(path=rst_path, line=body_start + 1, kind="code-block", source=source, marker=marker, marker_arg=marker_arg)
        )
        i = j
    return blocks


# --------------------------------------------------------------------------- toctree ordering
def toctree_targets(index_path: Path) -> list[str]:
    """The entries of every toctree in ``index_path``, in order, as written."""
    lines = index_path.read_text(encoding="utf-8").splitlines()
    targets: list[str] = []
    i = 0
    while i < len(lines):
        if not TOCTREE_RE.match(lines[i]):
            i += 1
            continue
        indent = _indent_width(lines[i])
        j = i + 1
        while j < len(lines):
            cur = lines[j]
            if not cur.strip():
                j += 1
                continue
            if _indent_width(cur) <= indent:
                break
            stripped = cur.strip()
            if not stripped.startswith(":"):
                m = TOCTREE_TARGET_RE.match(stripped)
                targets.append(m["target"].strip() if m else stripped)
            j += 1
        i = j
    return targets


def chapter_files(index_path: Path) -> list[Path]:
    """Every RST file reachable from ``index_path``, depth-first in toctree order."""
    files = [index_path]
    for target in toctree_targets(index_path):
        candidate = (index_path.parent / target).with_suffix(".rst")
        if candidate.name == "index.rst" and candidate.exists():
            files.extend(chapter_files(candidate))
        elif candidate.exists():
            files.append(candidate)
    return files


def chapter_indexes() -> list[Path]:
    """The chapter ``index.rst`` files listed in ``contents.rst``, in reading order."""
    indexes = []
    for target in toctree_targets(CONTENTS):
        candidate = (ROOT / target).with_suffix(".rst")
        if candidate.name == "index.rst" and candidate.exists():
            indexes.append(candidate)
    return indexes


def _all_content_rst() -> list[Path]:
    out = []
    for path in ROOT.rglob("*.rst"):
        rel_parts = path.relative_to(ROOT).parts
        if rel_parts[0] in EXCLUDED_DIRS:
            continue
        out.append(path)
    return sorted(out)


def build_units() -> list[Unit]:
    """Chapters from the table of contents, plus one unit per RST file not reached by it."""
    units: list[Unit] = []
    seen: set[Path] = set()
    for index in chapter_indexes():
        files = chapter_files(index)
        seen.update(f.resolve() for f in files)
        blocks = [b for f in files for b in extract_blocks(f)]
        units.append(Unit(name=index.parent.name, files=files, blocks=blocks))
    for path in _all_content_rst():
        if path.resolve() in seen:
            continue
        blocks = extract_blocks(path)
        if blocks:
            units.append(Unit(name=f"orphan:{_relative(path)}", files=[path], blocks=blocks))
    return units


# --------------------------------------------------------------------------- environment
def fetch_dataset(url: str) -> Path:
    """Return a local copy of an openmv.net file, downloading it on first use."""
    name = OPENMV_RE.match(url)["name"]
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    target = CACHE_DIR / name
    if not target.exists():
        request = urllib.request.Request(url, headers={"User-Agent": "pid-book-code-check"})
        with urllib.request.urlopen(request, timeout=120) as response:  # noqa: S310 (fixed host)
            data = response.read()
        tmp = target.with_suffix(target.suffix + ".part")
        tmp.write_bytes(data)
        tmp.replace(target)
    return target


def _install_dataset_cache() -> None:
    try:
        import pandas as pd
    except ImportError:
        return
    original = pd.read_csv
    if getattr(original, "_pid_book_cached", False):
        return

    def read_csv(filepath_or_buffer, *args, **kwargs):  # type: ignore[no-untyped-def]
        if isinstance(filepath_or_buffer, str) and OPENMV_RE.match(filepath_or_buffer):
            filepath_or_buffer = str(fetch_dataset(filepath_or_buffer))
        return original(filepath_or_buffer, *args, **kwargs)

    read_csv._pid_book_cached = True  # type: ignore[attr-defined]
    read_csv.__doc__ = original.__doc__
    pd.read_csv = read_csv


def _install_library_cache() -> None:
    """Serve process-improve's own openmv.net downloads (``load_sbr``, ``load_fmc``, ...) from the cache.

    The library's loaders fetch through ``process_improve._remote_data.fetch_remote_bytes``
    and never reach the wrapped ``pd.read_csv``. The CSV and Excel readers look that
    name up in their module at call time, so replacing the module attribute covers
    every loader. ``_remote_data`` is private: if the library renames it, fail loudly
    rather than silently download on every run again.
    """
    try:
        import process_improve  # noqa: F401
    except ImportError:
        return
    try:
        from process_improve import _remote_data
    except ImportError as exc:
        raise RuntimeError(
            "process_improve._remote_data is gone, so the checker can no longer serve the "
            "library's sample-data downloads from .cache/openmv: update _install_library_cache."
        ) from exc
    original = getattr(_remote_data, "fetch_remote_bytes", None)
    if original is None:
        raise RuntimeError(
            "process_improve._remote_data.fetch_remote_bytes is gone: update _install_library_cache."
        )
    if getattr(original, "_pid_book_cached", False):
        return

    def fetch_remote_bytes(url, timeout=None):  # type: ignore[no-untyped-def]
        if isinstance(url, str) and OPENMV_RE.match(url):
            return fetch_dataset(url).read_bytes()
        return original(url, timeout=timeout)

    fetch_remote_bytes._pid_book_cached = True  # type: ignore[attr-defined]
    fetch_remote_bytes.__doc__ = original.__doc__
    _remote_data.fetch_remote_bytes = fetch_remote_bytes


def configure_environment() -> None:
    """Make plotting headless and route openmv.net reads through the cache. Idempotent."""
    os.environ.setdefault("MPLBACKEND", "Agg")
    with contextlib.suppress(ImportError):
        import matplotlib

        matplotlib.use("Agg", force=True)
        import matplotlib.pyplot as plt

        plt.show = lambda *args, **kwargs: None
    with contextlib.suppress(ImportError):
        import plotly.basedatatypes as basedatatypes
        import plotly.io as pio

        basedatatypes.BaseFigure.show = lambda self, *args, **kwargs: None
        pio.show = lambda *args, **kwargs: None
    _install_dataset_cache()
    _install_library_cache()


# --------------------------------------------------------------------------- warnings
def _is_library_category(category: type[Warning]) -> bool:
    module = getattr(category, "__module__", "") or ""
    return module == "process_improve" or module.startswith("process_improve.")


def _classify_warnings(caught: Iterable[warnings.WarningMessage], filename: str) -> tuple[list[str], list[str]]:
    """Split captured warnings attributed to ``filename`` into (failures, notices)."""
    failures, notices = [], []
    for w in caught:
        if w.filename != filename:
            continue
        text = f"{w.category.__name__} at line {w.lineno}: {w.message}"
        if issubclass(w.category, DeprecationWarning) or _is_library_category(w.category):
            failures.append(text)
        elif issubclass(w.category, FutureWarning):
            notices.append(text)
    return failures, notices


# --------------------------------------------------------------------------- expected output
def _comments(source: str) -> tuple[list[str], list[str]]:
    """The comments of a block, in reading order: those attached to a ``print``, and the rest.

    A comment is attached to a ``print`` when it ends the print's last line, or sits on
    the comment-only lines right after it with no blank line between. That is where
    the book echoes a result. Code that does not parse has no comments to read.
    """
    try:
        tree = ast.parse(source)
    except SyntaxError:
        return [], []
    comments: dict[int, tuple[str, bool]] = {}  # line -> (text, the line also holds code)
    for token in tokenize.generate_tokens(io.StringIO(source).readline):
        if token.type == tokenize.COMMENT:
            comments[token.start[0]] = (token.string[1:].strip(), bool(token.line[: token.start[1]].strip()))
    attached: set[int] = set()
    for node in ast.walk(tree):
        call = node.value if isinstance(node, ast.Expr) else None
        if isinstance(call, ast.Call) and getattr(call.func, "id", "") == "print":
            line = node.end_lineno
            attached.update({line} & comments.keys())
            while (line := line + 1) in comments and not comments[line][1]:
                attached.add(line)
    echoes = [comments[line][0] for line in sorted(attached)]
    rest = [text for line, (text, _) in sorted(comments.items()) if line not in attached]
    return echoes, rest


def expected_output_lines(source: str) -> list[str]:
    """Comments that echo a print result: ``print(x)  # 1.23``, or ``# 1.23`` on the next lines."""
    return [text for text in _comments(source)[0] if re.search(r"\d", text) and not _looks_like_prose(text)]


# A number, an array or a labelled row, and nothing else: "0.3989", "(5, 60)",
# "array([0.1, 0.2,", "Temp9    -0.918". The two spaces after a label are how pandas
# aligns a row; they keep "Step 2" out.
_NUMBER = r"[-+]?\d+\.?\d*(?:[eE][-+]?\d+)?"
VALUE_RE = re.compile(rf"^(?:array\()?[\[({{\s]*(?:[A-Za-z_]\w*\s{{2,}})?{_NUMBER}(?:[\s,]+{_NUMBER})*[\])}}\s,]*$")


def unprinted_results(source: str) -> list[str]:
    """Comments that hold a result and are attached to no ``print``.

    ``norm.pdf(0)  # 0.3989`` reads as output, but a script shows nothing there, so no
    run can compare the number and a wrong one stays. Print the value instead, and
    echo what it prints on the next line.
    """
    return [text for text in _comments(source)[1] if VALUE_RE.match(text)]


def _looks_like_prose(text: str) -> bool:
    """A comment with several plain words is an explanation, not an echoed result.

    Two kinds of comment carry many words and are still echoes, so neither counts here.
    A dict or list repr spends its words on quoted keys (``{'ClockTime': -8.1, ...}``),
    so only words outside quotes are counted. A printed sentence of results carries
    several numbers (``Composition: RMSEE 0.00106 (0.71 sd), RMSEP 0.00122 (0.81 sd)``),
    where an explanation rarely carries more than one or two, so three numbers or more
    marks a result. Without this, an echoed line was silently dropped and the number it
    pinned went unchecked.
    """
    outside_quotes = re.sub(r"'[^']*'|\"[^\"]*\"", " ", text)
    words = re.findall(r"[A-Za-z]{2,}", outside_quotes)
    numbers = re.findall(r"\d+(?:\.\d+)?", text)
    return len(words) >= 5 and len(numbers) < 3


# A zero's sign is rounding noise: it flips with the BLAS kernel or a library release while the value
# stays the same, so "-0.0" and "0.0" (or "-0." and "0.") compare equal. "-0.05" is left alone.
# NumPy pads "[" with a space where a sign could go, so that padding is dropped too.
SIGNED_ZERO_RE = re.compile(r"(?<![\w.])-(0(?:\.0*)?)(?![\d.])")


def _normalise(text: str) -> str:
    text = re.sub(r"\[\s+", "[", re.sub(r"\s+", " ", text).strip())
    return SIGNED_ZERO_RE.sub(r"\1", text)


def output_mismatches(source: str, stdout: str) -> list[str]:
    printed = _normalise(stdout)
    return [exp for exp in expected_output_lines(source) if _normalise(exp) not in printed]


# --------------------------------------------------------------------------- recorded output
# An echo holds a number that the page shows. Everything else a block prints (a model
# summary, a value at full precision) is held by a recorded copy instead, which keeps the
# page short and still fails the check when a release of the library changes a result.
RECORDED = ROOT / "tests" / "recorded-output"
VARIES = "<differs from run to run>"
# Processors round differently in the last digit. That is invisible in most results, but not in a
# statistic of residuals that are zero apart from rounding. Recording under the arithmetic of this
# machine and of two older processor types finds those numbers, before CI runs on another machine.
PROCESSORS = ("", "Haswell", "Prescott")  # values of OPENBLAS_CORETYPE; "" is this machine
# The date and time that a statsmodels summary prints, and an object's address in memory.
VOLATILE_RE = re.compile(
    r"\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} \w{3} \d{4}\b|\b\d{2}:\d{2}:\d{2}\b|0x[0-9a-fA-F]+"
)
FLOAT_RE = re.compile(r"[-+]?\d+\.?\d*(?:[eE][-+]?\d+)?")


def unechoed_lines(source: str, stdout: str) -> list[str]:
    """The printed lines that hold a number and that no comment of the block echoes."""
    echoed = _normalise(" ".join(_comments(source)[0]))
    lines = (_normalise(VOLATILE_RE.sub("<volatile>", line)) for line in stdout.splitlines())
    return [line for line in lines if re.search(r"\d", line) and line not in echoed]


def block_key(source: str) -> str:
    """Identify a block by its code alone, so that moving it or editing a comment changes nothing.

    The text is hashed, without comments and spaces. ``ast.dump`` would do the same with less code,
    but what it writes differs between versions of Python.
    """
    lines = source.split("\n")
    with contextlib.suppress(tokenize.TokenError, SyntaxError):
        for token in tokenize.generate_tokens(io.StringIO(source).readline):
            if token.type == tokenize.COMMENT:
                row, column = token.start
                lines[row - 1] = lines[row - 1][:column]
    return hashlib.sha256("".join("".join(lines).split()).encode()).hexdigest()[:12]


def _same_line(recorded: str, printed: str) -> bool:
    """Equal text, and numbers equal to six figures: the rest is rounding of the machine."""
    if recorded == VARIES:
        return True
    if FLOAT_RE.sub("#", recorded) != FLOAT_RE.sub("#", printed):
        return False
    pairs = zip(FLOAT_RE.findall(recorded), FLOAT_RE.findall(printed), strict=True)
    return all(math.isclose(float(a), float(b), rel_tol=1e-6, abs_tol=1e-9) for a, b in pairs)


def recorded_changes(recorded: list[str] | None, lines: list[str]) -> list[str]:
    """What differs between the recorded copy of a block's output and what it printed now."""
    if recorded is None:
        return [f"not recorded: {line}" for line in lines]
    if set(recorded) == {VARIES}:  # random output: even the number of lines may differ
        return []
    if len(recorded) != len(lines):
        return [f"{len(recorded)} lines recorded, {len(lines)} printed"]
    return [f"recorded: {a}\n  printed:  {b}" for a, b in zip(recorded, lines, strict=True) if not _same_line(a, b)]


def _recorded_file(path: Path) -> Path:
    return RECORDED / f"{path.resolve().relative_to(ROOT.resolve()).parts[0]}.json"


def recorded_output(block: Block, source: str) -> list[str] | None:
    """The recorded lines of a block of the book, or None when it has none."""
    try:
        records = json.loads(_recorded_file(block.path).read_text(encoding="utf-8"))
    except (FileNotFoundError, ValueError):  # ValueError: a block outside the book, in a test
        return None
    return records.get(f"{_relative(block.path)} {block_key(source)}", {}).get("output")


def merge_runs(first: dict, *others: dict) -> dict:
    """The output of several runs of a chapter, with the lines that differ marked as such."""
    merged = {}
    for key, entry in first.items():
        lines, rest = entry["output"], [other[key]["output"] for other in others]
        same_length = all(len(run) == len(lines) for run in rest)
        output = [
            line if same_length and all(_same_line(line, run[i]) for run in rest) else VARIES
            for i, line in enumerate(lines)
        ]
        merged[key] = {"starts": entry["starts"], "output": output}
    return merged


# --------------------------------------------------------------------------- running
def _format_exception(exc: BaseException) -> str:
    frames = [f for f in traceback.extract_tb(exc.__traceback__) if f.filename != __file__]
    text = "".join(traceback.format_list(frames)) if frames else ""
    return text + "".join(traceback.format_exception_only(type(exc), exc))


MODULE_NAME_RE = re.compile(r"^[A-Za-z_]\w*(\.[A-Za-z_]\w*)*$")


def _required_modules(spec: str) -> list[str]:
    """Module names of a ``requires`` argument; anything after ``--`` is the reason."""
    return spec.split("--", 1)[0].split()


def _missing_modules(spec: str) -> list[str]:
    return [name for name in _required_modules(spec) if importlib.util.find_spec(name) is None]


def run_block(block: Block, namespace: dict, *, strict_output: bool = False) -> Outcome:
    """Execute one block inside ``namespace`` and classify the result."""
    if block.marker == "skip":
        return Outcome(block, "skipped", f"skip: {block.marker_arg or 'no reason given'}")
    if block.marker == "requires":
        names = _required_modules(block.marker_arg)
        malformed = [name for name in names if not MODULE_NAME_RE.match(name)]
        if not names or malformed:
            detail = (
                "malformed `requires` marker: expected module names, optionally followed by "
                f"`-- <reason>`; got {block.marker_arg!r}"
            )
            return Outcome(block, "failed", detail)
        missing = _missing_modules(block.marker_arg)
        if missing:
            return Outcome(block, "skipped", f"requires {' '.join(missing)} (not installed)")

    if block.kind == "literalinclude":
        assert block.include is not None
        if not block.include.exists():
            return Outcome(block, "failed", f"literalinclude target does not exist: {block.include}")
        source = block.include.read_text(encoding="utf-8")
        filename = _relative(block.include)
        target_ns = namespace
        workdir: contextlib.AbstractContextManager = tempfile.TemporaryDirectory()
    else:
        source = "\n" * (block.line - 1) + block.source  # keep the book's line numbers
        filename = _relative(block.path)
        target_ns = namespace
        workdir = contextlib.nullcontext(None)

    buffer = io.StringIO()
    started = time.perf_counter()
    with warnings.catch_warnings(record=True) as caught:
        warnings.simplefilter("always")
        try:
            # stderr holds progress bars, whose lines differ from run to run: it is not a printed result.
            with workdir as tmp, contextlib.redirect_stdout(buffer), contextlib.redirect_stderr(io.StringIO()):
                cwd = contextlib.chdir(tmp) if tmp else contextlib.nullcontext()
                with cwd:
                    code = compile(source, filename, "exec")
                    exec(code, target_ns)  # noqa: S102 (this is the point of the script)
        except KeyboardInterrupt:
            raise
        except BaseException as exc:  # noqa: BLE001 (any failure is a failed block)
            return Outcome(block, "failed", _format_exception(exc), buffer.getvalue(), time.perf_counter() - started)
    elapsed = time.perf_counter() - started
    failures, notices = _classify_warnings(caught, filename)
    if failures and block.marker != "allow-warnings":
        detail = "warnings attributed to the book's code:\n  " + "\n  ".join(failures)
        return Outcome(block, "failed", detail, buffer.getvalue(), elapsed, notices)
    mismatches = output_mismatches(source, buffer.getvalue())
    unprinted = unprinted_results(source)
    lines = unechoed_lines(source, buffer.getvalue())
    unrecorded = recorded_changes(recorded_output(block, source), lines) if lines else []
    problems = []
    if mismatches:
        problems.append("expected output not found in what the block printed:\n  " + "\n  ".join(mismatches))
    if unprinted:
        problems.append(
            "a result in a comment that no print produces, so nothing checks it "
            "(print the value and echo its output on the next line):\n  " + "\n  ".join(unprinted)
        )
    if unrecorded:
        problems.append(
            "printed numbers that no comment echoes, and that differ from the recorded copy.\n"
            "If a result changed: correct the text, captions and figures that depend on it. Then run\n"
            f"`make record-output CHAPTER={_relative(block.path).partition('/')[0]}`. A number that the text quotes\n"
            "belongs in an echo:\n  " + "\n  ".join(unrecorded)
        )
    failed = bool(problems) and strict_output
    detail = "\n".join(problems) if failed else ""
    status = "failed" if failed else "passed"
    return Outcome(block, status, detail, buffer.getvalue(), elapsed, notices, mismatches, unprinted, unrecorded)


def run_unit(unit: Unit, *, strict_output: bool = False, verbose: bool = False) -> list[Outcome]:
    namespace: dict = {"__name__": "__pid_book__"}
    outcomes = []
    for block in unit.blocks:
        outcome = run_block(block, namespace, strict_output=strict_output)
        outcomes.append(outcome)
        if verbose:
            print(f"  [{outcome.status:7s}] {block.label}  ({outcome.seconds:.1f}s)", flush=True)
    return outcomes


# --------------------------------------------------------------------------- reporting
def format_report(unit: Unit, outcomes: list[Outcome], *, only_failures: bool = False) -> str:
    counts = {s: sum(1 for o in outcomes if o.status == s) for s in ("passed", "skipped", "failed")}
    total_seconds = sum(o.seconds for o in outcomes)
    lines = [
        f"{unit.name}: {len(outcomes)} blocks, {counts['passed']} passed, "
        f"{counts['skipped']} skipped, {counts['failed']} failed ({total_seconds:.0f}s)"
    ]
    reported_skips: set[tuple[str, str]] = set()
    for o in outcomes:
        if o.status == "failed":
            lines.append(f"\nFAILED {o.block.label}")
            if o.block.kind == "code-block":
                excerpt = o.block.source.rstrip().splitlines()
                shown = excerpt[:12] + (["    ..."] if len(excerpt) > 12 else [])
                lines.extend("    | " + s for s in shown)
            lines.append(textwrap.indent(o.detail.rstrip(), "    "))
            if o.stdout.strip():
                tail = o.stdout.rstrip().splitlines()[-15:]
                lines.append("    -- output --")
                lines.extend("    " + s for s in tail)
        elif not only_failures:
            if o.status == "skipped":
                same = (_relative(o.block.path), o.detail)
                if same not in reported_skips:
                    reported_skips.add(same)
                    count = sum(
                        1
                        for other in outcomes
                        if other.status == "skipped"
                        and (_relative(other.block.path), other.detail) == same
                    )
                    suffix = f" ({count} blocks)" if count > 1 else ""
                    where = _relative(o.block.path) if count > 1 else o.block.label
                    lines.append(f"SKIPPED {where}{suffix}: {o.detail}")
            if o.output_mismatches:
                lines.append(f"OUTPUT? {o.block.label}: expected but not printed: {o.output_mismatches}")
            if o.unprinted:
                lines.append(f"OUTPUT? {o.block.label}: a result that no print produces: {o.unprinted}")
            if o.unrecorded:
                lines.append(f"OUTPUT? {o.block.label}: differs from the recorded output: {o.unrecorded}")
            for notice in o.notices:
                lines.append(f"NOTICE  {o.block.label}: {notice}")
    return "\n".join(lines)


# --------------------------------------------------------------------------- CLI
def _select_units(units: list[Unit], chapters: list[str], file: str | None, alone: bool) -> list[Unit]:
    if file:
        wanted = (ROOT / file).resolve()
        if alone:
            return [Unit(name=_relative(wanted), files=[wanted], blocks=extract_blocks(wanted))]
        for unit in units:
            resolved = [f.resolve() for f in unit.files]
            if wanted in resolved:
                cut = resolved.index(wanted) + 1
                files = unit.files[:cut]
                blocks = [b for b in unit.blocks if b.path.resolve() in set(resolved[:cut])]
                return [Unit(name=f"{unit.name} (up to {_relative(wanted)})", files=files, blocks=blocks)]
        sys.exit(f"{file} is not part of any chapter; use --alone to run it by itself")
    if chapters:
        by_name = {u.name: u for u in units}
        unknown = [c for c in chapters if c not in by_name]
        if unknown:
            sys.exit(f"unknown chapter(s): {unknown}; known: {sorted(by_name)}")
        return [by_name[c] for c in chapters]
    return units


def _preflight() -> None:
    """Refuse to run in an environment that has no library to check against.

    Running the checker from the book's own virtualenv is the easy mistake: that
    environment has Sphinx and nothing else, so every block fails on an import and
    the report looks like the book is broken rather than the environment.
    """
    if importlib.util.find_spec("process_improve") is not None:
        return
    sys.exit(
        "process_improve is not importable in this environment, so every block would\n"
        "fail on its import. Run the checker through make, which resolves the library\n"
        "the way a reader's pip install does:\n"
        "    make check-code\n"
        "    make check-code-chapter CHAPTER=<dir>\n"
        "    make check-code-file FILE=<path.rst>\n"
        "See CLAUDE.md, 'Every Python case in the book runs in CI'."
    )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--chapter", action="append", default=[], help="chapter directory name (repeatable)")
    parser.add_argument("--file", help="run one RST file, after the files that precede it in its chapter")
    parser.add_argument("--alone", action="store_true", help="with --file: run the file in a fresh namespace")
    parser.add_argument("--list", action="store_true", help="list chapters, files and blocks; do not run")
    parser.add_argument(
        "--strict-output",
        action="store_true",
        help="fail when an echoed result does not match, or no print produces it",
    )
    parser.add_argument(
        "--record", action="store_true", help="write the printed numbers that no comment echoes to tests/recorded-output"
    )
    parser.add_argument("--dump", help=argparse.SUPPRESS)  # where a child process writes its unechoed lines
    parser.add_argument("-v", "--verbose", action="store_true", help="print one line per block as it runs")
    parser.add_argument("--in-process", action="store_true", help=argparse.SUPPRESS)  # set by the parent process
    args = parser.parse_args(argv)

    units = _select_units(build_units(), args.chapter, args.file, args.alone)
    if args.list:
        for unit in units:
            print(f"{unit.name}: {len(unit.blocks)} blocks in {len(unit.files)} files")
            for block in unit.blocks:
                flag = f"  [{block.marker} {block.marker_arg}]".rstrip() if block.marker else ""
                print(f"    {block.kind:14s} {block.label}{flag}")
        return 0

    if args.record:
        _preflight()
        return _record(units)

    # Whole chapters run in a child process each, so nothing leaks between them.
    # A single file (or an explicit --in-process) runs here.
    if not args.in_process and not args.file:
        _preflight()
        return _run_in_subprocesses(units, args)

    _preflight()
    configure_environment()
    failed_total = 0
    for unit in units:
        if args.verbose:
            print(f"\n== {unit.name} ==", flush=True)
        outcomes = run_unit(unit, strict_output=args.strict_output, verbose=args.verbose)
        if args.dump:
            Path(args.dump).write_text(json.dumps(_unechoed_by_block(outcomes)), encoding="utf-8")
        print(format_report(unit, outcomes), flush=True)
        print()
        failed_total += sum(1 for o in outcomes if o.status == "failed")
    if failed_total:
        print(f"{failed_total} block(s) failed.")
        return 1
    print("All blocks passed.")
    return 0


def _unechoed_by_block(outcomes: list[Outcome]) -> dict:
    """The unechoed lines of every block that ran, keyed as in the recorded files."""
    records = {}
    for o in outcomes:
        source = o.block.include.read_text(encoding="utf-8") if o.block.include else o.block.source
        lines = [] if o.status == "skipped" else unechoed_lines(source, o.stdout)
        if lines:
            starts = next((line.strip() for line in source.splitlines() if line.strip()), "")
            records[f"{_relative(o.block.path)} {block_key(source)}"] = {"starts": starts, "output": lines}
    return records


def _record(units: list[Unit]) -> int:
    """Run each chapter once for every processor type, and write what it prints without an echo."""
    import subprocess

    RECORDED.mkdir(exist_ok=True)
    for unit in (u for u in units if u.blocks):
        with tempfile.TemporaryDirectory() as folder:
            dumps = [Path(folder) / f"run{processor}.json" for processor in PROCESSORS]
            runs = [
                subprocess.Popen(  # noqa: S603 (arguments are our own)
                    [sys.executable, __file__, "--chapter", unit.name, "--in-process", "--dump", str(dump)],
                    cwd=ROOT,
                    env=os.environ | {"OPENBLAS_CORETYPE": processor},
                    stdout=subprocess.DEVNULL,
                )
                for dump, processor in zip(dumps, PROCESSORS, strict=True)
            ]
            exit_codes = [run.wait() for run in runs]
            if any(exit_codes):
                print(f"{unit.name}: a block fails; nothing recorded. Run make check-code-chapter first.")
                return 1
            records = merge_runs(*(json.loads(dump.read_text(encoding="utf-8")) for dump in dumps))
        target = _recorded_file(unit.files[0])
        target.unlink(missing_ok=True)
        if records:
            target.write_text(json.dumps(records, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
        varying = sum(line == VARIES for r in records.values() for line in r["output"])
        lines = sum(len(r["output"]) for r in records.values())
        print(f"{unit.name}: {lines} lines of {len(records)} blocks recorded, {varying} of them vary", flush=True)
    return 0


def _run_in_subprocesses(units: list[Unit], args: argparse.Namespace) -> int:
    import subprocess

    flags = ["--in-process"]
    if args.strict_output:
        flags.append("--strict-output")
    if args.verbose:
        flags.append("-v")
    failed = 0
    for unit in units:
        result = subprocess.run(  # noqa: S603 (arguments are our own)
            [sys.executable, __file__, "--chapter", unit.name, *flags], check=False, cwd=ROOT
        )
        failed += result.returncode != 0
    if failed:
        print(f"{failed} chapter(s) had failing blocks.")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
