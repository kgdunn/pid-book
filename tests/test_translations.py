"""The editions in other languages (my-extensions/translations.py, tools/build_translations.py).

A translator works on prose, so what can go wrong is everything around it: an equation or a link
lost from a paragraph, a number changed, or a page that links to an address nobody built. The tests
compare every translated paragraph with its English, and pin how the editions link to each other.
"""

import importlib
import re
import sys
from pathlib import Path
from types import SimpleNamespace

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
translations = importlib.import_module("my-extensions.translations")
build_translations = importlib.import_module("build_translations")

PAGE = "design-analysis-experiments/changing-one-single-variable-at-a-time"
ROLE = re.compile(r":([\w+.-]+):`([^`<]*?)(?:<([^>]+)>)?`")
SUBSTITUTION = re.compile(r"\|[\w+-]+\|")
LITERAL = re.compile(r"``[^`]+``")

#: How each edition writes a number: its decimal mark, and its thousands separator.
NUMBERS = {
    "en": ".,",
    "es": ".\u00a0",
    "de": ",.",
    "fr": ",\u00a0",
    "pt_BR": ",.",
    "it": ",.",
    "nl": ",.",
}
DECADES = {"20 世纪 20 年代": "1920"}  # Chinese counts a decade within its century


def messages(path: Path) -> list[tuple[str, str]]:
    """The (English, translation) pairs of a catalogue, without the header and the gaps."""
    pairs = []
    for block in re.split(r"\n\s*\n", path.read_text(encoding="utf-8")):
        found = re.search(r'^msgid ((?:".*"\n?)+)msgstr ((?:".*"\n?)+)', block, re.M)
        if found:
            english, text = (
                "".join(re.findall(r'"(.*)"', part)).replace('\\"', '"').replace("\\\\", "\\")
                for part in found.groups()
            )
            if english and text:
                pairs.append((english, text))
    return pairs


def marks(text: str) -> list[str]:
    """The equations, link targets, substitutions and code of a paragraph, in no particular order."""
    roles = [f"{role}:{(target or body).strip()}" for role, body, target in ROLE.findall(text)]
    return sorted(roles + SUBSTITUTION.findall(text) + LITERAL.findall(text))


def numbers(text: str, language: str) -> list[str]:
    """The numbers of a paragraph as English writes them, outside its roles, links and code."""
    decimal, thousands = NUMBERS.get(language, ".,")
    for decade, digits in DECADES.items():
        text = text.replace(decade, digits)
    text = re.sub(r"`[^`]*`", "", LITERAL.sub("", text))
    text = re.sub(rf"(?<=\d){re.escape(thousands)}(?=\d{{3}}(?!\d))", "", text)
    return sorted(
        re.findall(r"\d+(?:\.\d+)?", text.replace(decimal, ".") if decimal != "." else text)
    )


CATALOGUES = [
    pytest.param(language, path, id=f"{language}:{path.stem}")
    for language in translations.EDITIONS
    for path in sorted((ROOT / "locale" / language / "LC_MESSAGES").rglob("*.po"))
]


@pytest.mark.parametrize(("language", "path"), CATALOGUES)
def test_a_translation_keeps_the_equations_links_and_numbers(language, path):
    pairs = messages(path)
    assert pairs
    for english, text in pairs:
        assert marks(text) == marks(english), english[:60]
        assert numbers(text, language) == numbers(english, "en"), english[:60]


@pytest.mark.parametrize(("language", "path"), CATALOGUES)
def test_a_catalogue_belongs_to_a_page_of_the_book(language, path):
    page = path.relative_to(ROOT / "locale" / language / "LC_MESSAGES").with_suffix(".rst")
    assert (ROOT / page).is_file()


def test_code_in_a_paragraph_is_compared_as_code_and_not_as_numbers():
    english = "The cutoff, ``ppf(0.975, df=11)``, is 2.2."
    assert numbers("Il limite, ``ppf(0.975, df=11)``, vale 2,2.", "it") == numbers(english, "en")
    assert marks("Il limite, ``ppf(0.975, df=11)``, vale 2,2.") == marks(english)
    assert marks("Il limite, ``ppf(0,975, df=11)``, vale 2,2.") != marks(english)


def test_the_row_of_links_leads_from_each_edition_to_the_others():
    english = translations.language_links(PAGE, "en", ["en", "es", "pt_BR"])
    assert '<span lang="en" aria-current="true">English</span>' in english
    assert f'<a lang="es" hreflang="es" href="../es/{PAGE}">Español</a>' in english
    spanish = translations.language_links(PAGE, "es", ["en", "es", "pt_BR"])
    assert f'<a lang="en" hreflang="en" href="../../{PAGE}">English</a>' in spanish
    assert f'<a lang="pt-BR" hreflang="pt-BR" href="../../pt-br/{PAGE}">Português</a>' in spanish


def test_search_engines_are_given_every_edition_by_its_full_address():
    tags = translations.hreflang_tags("a/page", ["en", "zh_CN"], "https://example.org/pid/")
    assert 'hreflang="en" href="https://example.org/pid/a/page"' in tags
    assert 'hreflang="zh-CN" href="https://example.org/pid/zh-cn/a/page"' in tags
    assert 'hreflang="x-default" href="https://example.org/pid/a/page"' in tags


def test_a_link_to_a_page_without_a_translation_goes_to_the_english_page():
    builder = SimpleNamespace(get_target_uri=lambda docname, typ=None: docname)
    translations.link_to_english(builder, {"a/translated"})
    assert builder.get_target_uri("a/translated") == "a/translated"
    assert builder.get_target_uri("b/english-only") == "../b/english-only"


def test_an_edition_keeps_only_the_images_that_differ_from_the_english_book(tmp_path):
    for folder, label in (("english", "Yield"), ("own", "Rendimiento")):
        (tmp_path / folder).mkdir()
        (tmp_path / folder / "same.png").write_text("plot")
        (tmp_path / folder / "labels.png").write_text(label)
    shared = build_translations.shared_images(tmp_path / "own", tmp_path / "english")
    assert shared == {"same.png"}
    page = '<img src="../_images/same.png" /><img src="../_images/labels.png" />'
    assert build_translations.use_shared(page, shared) == (
        '<img src="../../_images/same.png" /><img src="../_images/labels.png" />'
    )


def test_an_edition_uses_the_styles_of_the_english_book_and_its_own_images():
    page = (
        '<html data-content_root="../"><link href="../_static/a.css?v=1" />'
        '<script src="../_static/translations.js?v=2"></script>'
        '<img src="../_images/plot.png" />'
    )
    assert build_translations.use_shared(page) == (
        '<html data-content_root="../../"><link href="../../_static/a.css?v=1" />'
        '<img src="../_images/plot.png" />'
    )
    assert 'data-content_root="../"' in build_translations.use_shared('data-content_root="./"')
