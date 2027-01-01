"""Build the pages that exist in other languages, beside the English book.

    uv run python tools/build_translations.py _build/html

``make html`` runs this after the English build, and before Pagefind indexes the result. Each
language with catalogues in ``locale/`` becomes a folder of the output: ``_build/html/es/`` is
served at ``/pid/es/``. See ``my-extensions/translations.py`` for how an edition fits the book.

Sphinx reads the whole book for each language, which keeps the numbering and the cross-references
those of the English book, and writes only the pages named on its command line with the pages that
list them in a table of contents. What is not a translated page, or an image on one, is removed
again: no English page is published twice, and an edition uses the styles and scripts of the English
book rather than a copy of its own.
"""

from __future__ import annotations

import importlib
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
translations = importlib.import_module("my-extensions.translations")

#: Folders with the same files in every edition: the English book's are used.
SHARED = ("_static", "_downloads")
#: A page's way to one of those folders, and to the top of its edition, as Sphinx writes them.
TO_SHARED = re.compile(rf"""(?<=["'(])((?:\.\./)*)(?=(?:{"|".join(SHARED)})/)""")
TO_TOP = re.compile(r'(?<=data-content_root=")([./]*)(?=")')
#: The one script Sphinx makes per language: the words of its own search page, which no edition has.
SEARCH_WORDS = re.compile(r'\s*<script src="[^"]*_static/translations\.js[^"]*"></script>')


def build(language: str, pages: set[str], target: Path) -> None:
    """Build the ``pages`` of one edition into ``target``, and nothing else."""
    command = [
        *("sphinx-build", "-q", "-E", "-j", "auto", "-b", "html"),
        *("-d", str(ROOT / "_build" / f"doctrees-{language}")),
        *("-D", f"language={language}", "-D", "html_copy_source=0", "-D", "html_use_index=0"),
        *(str(ROOT), str(target)),
        *(str(ROOT / f"{page}.rst") for page in sorted(pages)),
    ]
    subprocess.run(command, check=True, cwd=ROOT)
    for folder in SHARED:
        shutil.rmtree(target / folder, ignore_errors=True)
    for path in [path for path in target.rglob("*") if path.is_file()]:
        name = path.relative_to(target)
        if name.as_posix() in pages:
            path.write_text(use_shared(path.read_text(encoding="utf-8")), encoding="utf-8")
        elif name.parts[0] != "_images":
            path.unlink()


def use_shared(page: str) -> str:
    """Point a built page to the shared folders, one folder further up than its edition."""
    page = TO_SHARED.sub(r"../\1", SEARCH_WORDS.sub("", page))
    return TO_TOP.sub(lambda top: "../" + top[1].removeprefix("./"), page)


def main() -> None:
    output = Path(sys.argv[1]).resolve()
    for language, edition in translations.EDITIONS.items():
        pages = translations.pages_of(ROOT, language)
        if pages:
            print(f"{edition.name}: {len(pages)} page(s) in {edition.folder}", flush=True)
            build(language, pages, output / edition.folder)


if __name__ == "__main__":
    main()
