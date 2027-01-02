"""Build the pages that exist in other languages, beside the English book.

    uv run python tools/build_translations.py _build/html

``make html`` runs this after the English build, and before Pagefind indexes the result. Each
language with catalogues in ``locale/`` becomes a folder of the output: ``_build/html/es/`` is
served at ``/pid/es/``. See ``my-extensions/translations.py`` for how an edition fits the book.

Sphinx reads the whole book for each language, which keeps the numbering and the cross-references
those of the English book, and writes only the pages named on its command line with the pages that
list them in a table of contents. What is not a translated page is removed again: no English page is
published twice, and an edition uses the styles, scripts and images of the English book rather than a
copy of its own. An edition keeps only an image that differs, such as a figure with translated labels.
"""

from __future__ import annotations

import filecmp
import importlib
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
translations = importlib.import_module("my-extensions.translations")

#: Folders with the same files in every edition: the English book's are used.
SHARED = ("_static", "_downloads")
#: A page's way to one of those folders, and to the top of its edition, as Sphinx writes them.
TO_SHARED = re.compile(rf"""(?<=["'(])((?:\.\./)*)(?=(?:{"|".join(SHARED)})/)""")
#: A page's way to one image: up to the top of its edition, the folder, and the image's name.
TO_IMAGE = re.compile(r"""(?<=["'(])((?:\.\./)*)(_images/)([^"')]+)""")
TO_TOP = re.compile(r'(?<=data-content_root=")([./]*)(?=")')
#: The one script Sphinx makes per language: the words of its own search page, which no edition has.
SEARCH_WORDS = re.compile(r'\s*<script src="[^"]*_static/translations\.js[^"]*"></script>')

#: Editions that load MathJax from the book: jsDelivr, where the others get it, is unreliable in
#: mainland China. It stays with jsDelivr elsewhere, which has a server near most readers.
HOSTED_MATHJAX = ("zh_CN",)
MATHJAX = "mathjax@3.2.2"
#: The program, its fonts, and the extensions it loads when an equation needs one (``\boldsymbol``).
MATHJAX_FILES = (
    "es5/tex-mml-chtml.js",
    "es5/output/chtml/fonts/woff-v2/",
    "es5/input/tex/extensions/",
    "LICENSE",
)


def host_mathjax(static: Path) -> None:
    """Put MathJax and its fonts, from npm, in the book's own ``static`` folder."""
    with tempfile.TemporaryDirectory() as folder:
        subprocess.run(["npm", "pack", "--silent", MATHJAX], check=True, cwd=folder)
        with tarfile.open(next(Path(folder).glob("*.tgz"))) as package:
            for member in package.getmembers():
                member.name = member.name.removeprefix("package/")
                if member.name.startswith(MATHJAX_FILES):
                    package.extract(member, static / "mathjax", filter="data")


def build(language: str, pages: set[str], target: Path) -> None:
    """Build the ``pages`` of one edition into ``target``, and nothing else."""
    command = [
        *("sphinx-build", "-q", "-E", "-j", "auto", "-b", "html"),
        *("-d", str(ROOT / "_build" / f"doctrees-{language}")),
        *("-D", f"language={language}", "-D", "html_copy_source=0", "-D", "html_use_index=0"),
        *(
            ("-D", "mathjax_path=mathjax/es5/tex-mml-chtml.js")
            if language in HOSTED_MATHJAX
            else ()
        ),
        *(str(ROOT), str(target)),
        *(str(ROOT / f"{page}.rst") for page in sorted(pages)),
    ]
    subprocess.run(command, check=True, cwd=ROOT)
    for folder in SHARED:
        shutil.rmtree(target / folder, ignore_errors=True)
    images = shared_images(target / "_images", target.parent / "_images")
    interface = translations.Interface(ROOT, language)
    for path in [path for path in target.rglob("*") if path.is_file()]:
        name = path.relative_to(target)
        if name.as_posix() in pages:
            page = use_shared(path.read_text(encoding="utf-8"), images)
            path.write_text(interface.apply(page), encoding="utf-8")
        elif name.parts[0] != "_images" or name.name in images:
            path.unlink()


def shared_images(own: Path, english: Path) -> set[str]:
    """The names of the images in ``own`` that are the same file in the English book."""
    return {
        image.name
        for image in own.glob("*")
        if (english / image.name).is_file()
        and filecmp.cmp(image, english / image.name, shallow=False)
    }


def use_shared(page: str, images: set[str] = frozenset()) -> str:
    """Point a built page to the shared folders and images, one folder further up than its edition."""
    page = TO_SHARED.sub(r"../\1", SEARCH_WORDS.sub("", page))
    page = TO_IMAGE.sub(lambda way: "../" * (way[3] in images) + way[1] + way[2] + way[3], page)
    return TO_TOP.sub(lambda top: "../" + top[1].removeprefix("./"), page)


def main() -> None:
    output = Path(sys.argv[1]).resolve()
    for language, edition in translations.EDITIONS.items():
        pages = translations.pages_of(ROOT, language)
        if pages:
            if language in HOSTED_MATHJAX:
                host_mathjax(output / "_static")
            print(f"{edition.name}: {len(pages)} page(s) in {edition.folder}", flush=True)
            build(language, pages, output / edition.folder)


if __name__ == "__main__":
    main()
