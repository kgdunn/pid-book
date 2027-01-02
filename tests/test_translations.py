"""The editions in other languages (my-extensions/translations.py, tools/build_translations.py).

A translator works on prose, so what can go wrong is everything around it: an equation or a link
lost from a paragraph, a number changed, or a page that links to an address nobody built. The tests
compare every translated paragraph with its English, and pin how the editions link to each other.
"""

import html
import importlib
import re
import sys
from pathlib import Path
from types import SimpleNamespace

import pytest
from docutils import nodes
from docutils.utils import new_document
from translation_checks import (
    MARKUP,
    image_texts,
    is_equation,
    marks,
    messages,
    numbers,
    same_equation,
    same_numbers,
    split_equation,
)

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
translations = importlib.import_module("my-extensions.translations")
build_translations = importlib.import_module("build_translations")

PAGE = "design-analysis-experiments/changing-one-single-variable-at-a-time"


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
        if is_equation(english):
            assert same_equation(english, text), english[:60]
            continue
        assert marks(text) == marks(english), english[:60]
        assert same_numbers(english, text, language), english[:60]


@pytest.mark.parametrize(("language", "path"), CATALOGUES)
def test_no_translation_reads_as_a_list(language, path):
    """Sphinx drops a text such as "2. Zweitens" or "E. Box": it needs a backslash, "E\\. Box"."""
    for _, text in messages(path):
        assert not re.match(r"(\d+|[A-Za-z])[.)] |[-+*] ", text), text[:60]


@pytest.mark.parametrize(("language", "path"), CATALOGUES)
def test_a_catalogue_belongs_to_a_page_of_the_book(language, path):
    page = path.relative_to(ROOT / "locale" / language / "LC_MESSAGES").with_suffix(".rst")
    assert (ROOT / page).is_file()


def test_code_in_a_paragraph_is_compared_as_code_and_not_as_numbers():
    english = "The cutoff, ``ppf(0.975, df=11)``, is 2.2."
    assert numbers("Il limite, ``ppf(0.975, df=11)``, vale 2,2.", "it") == numbers(english, "en")
    assert marks("Il limite, ``ppf(0.975, df=11)``, vale 2,2.") == marks(english)
    assert marks("Il limite, ``ppf(0,975, df=11)``, vale 2,2.") != marks(english)


def test_the_words_of_an_equation_may_change_and_nothing_else():
    english = r"\text{PCR}_\text{new} = \frac{\text{Upper limit} - \text{LSL}}{6\sigma} \,\text{kg}"
    assert split_equation(english)[1] == ["Upper limit"]  # not a symbol, a subscript or a unit
    assert is_equation(english) and not is_equation(f"The ratio :math:`{english}`.")
    assert same_equation(english, english.replace("Upper limit", "Limite superior"))
    assert same_equation(english, english.replace("Upper limit", "规格上限"))
    assert not same_equation(english, english.replace("LSL", "LIE"))
    assert not same_equation(english, english.replace("6", "3"))
    assert not same_equation(english, english.replace("Upper limit", "Upper_limit"))
    label = r"\underbrace{\mathbf{t}_\text{new}}_{\text{expected to be small}} + x_{\text{new}}"
    assert split_equation(label)[1] == ["expected to be small"]
    assert marks(r"the :math:`i^\text{th}` row") == marks(r"de :math:`i`-de rij")
    assert marks(r"the :math:`i^{\text{th}}` row") == marks(r"第 :math:`i` 行")
    assert marks(r"the :math:`i^\text{th}` row") != marks(r"de :math:`j`-de rij")
    assert marks(r"a :math:`\text{size of 3}`") == marks(r"o :math:`\text{tamanho de 3}`")
    assert marks(r"a :math:`\text{size of 3}`") != marks(r"o :math:`\text{tamanho de 4}`")


def test_the_words_of_an_equation_with_an_accent_share_one_font():
    english = r"\text{PCR}_\text{new} = \frac{\text{limit}}{x_{\text{new}}}"
    french = r"\text{PCR}_\text{new} = \frac{\text{limite supérieure}}{x_{\text{new}}}"
    doctree = new_document("page")
    doctree += [nodes.math_block("", english), nodes.math_block("", french)]
    translations._accented_words(None, doctree, "page")
    serif = r"\style{font-family: Times New Roman, Times, serif}"
    assert doctree[0].astext() == english
    assert doctree[1].astext() == french.replace(r"\text{PCR}", serif + r"{\text{PCR}}").replace(
        r"\text{limite supérieure}", serif + r"{\text{limite supérieure}}"
    )


def test_an_equation_with_a_smaller_than_sign_is_compared_whole():
    english = "If :math:`K < N`, use :ref:`PLS <SECTION_PLS>`."
    assert marks(english) == ["math:K < N", "ref:SECTION_PLS"]
    assert marks("Si :math:`K < N`, use el :ref:`modelo PLS <SECTION_PLS>`.") == marks(english)
    assert marks("Si :math:`K < M`, use el :ref:`modelo PLS <SECTION_PLS>`.") != marks(english)


def test_a_number_that_english_spells_out_may_be_in_digits_where_that_is_usual():
    english = "The nine runs of 05 January 2010 gave 63%."
    assert same_numbers(english, "2010년 1월 05일의 실험 9회에서 63%를 얻었습니다.", "ko")
    assert same_numbers(english, "2010년 일월 05일의 실험 아홉 번에서 63%를 얻었습니다.", "ko")
    assert not same_numbers(english, "2010년 1월 05일의 실험 8회에서 63%를 얻었습니다.", "ko")
    assert not same_numbers(english, "2010년 1월 05일의 실험 9회에서 얻었습니다.", "ko")
    assert not same_numbers(english, "Die 9 Läufe vom 05. Januar 2010 ergaben 63 %.", "de")


@pytest.mark.parametrize(("language", "path"), CATALOGUES)
def test_an_image_description_has_no_markup(language, path):
    folder = ROOT / "locale" / language / "LC_MESSAGES"
    texts = image_texts(path.relative_to(folder).with_suffix("").as_posix())
    for english, text in messages(path):
        if re.sub(r"\s+", " ", english).strip() in texts and not MARKUP.search(english):
            assert not MARKUP.search(text), text


def test_eight_million_is_counted_in_ten_thousands_in_chinese_japanese_and_korean():
    assert same_numbers("nearly 8 million vehicles", "近 800 万辆", "zh_CN")
    assert same_numbers("nearly 8 million vehicles", "800만 대 가까이", "ko")
    assert not same_numbers("nearly 8 million vehicles", "近 80 万辆", "zh_CN")
    assert same_numbers("only component 2", "성분 2만", "ko")  # 만 also means only


def test_a_space_between_thousands_makes_one_number():
    assert same_numbers("the 18 743 samples", "die 18.743 Messwerte", "de")
    assert same_numbers("the 18 743 samples", "18,743 個のサンプル", "ja")
    assert not same_numbers("the 18 743 samples", "die 18,743 Messwerte", "de")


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


#: Every text of the interface in every language of the table, and what the scripts ask for.
INTERFACE = {language: translations.Interface(ROOT, language) for language in translations.COLUMNS}


@pytest.mark.parametrize("language", INTERFACE)
def test_the_interface_is_translated_around_the_article_and_not_in_it(language):
    page = (
        '<head></head><button title="Toggle secondary sidebar"><span>20 min</span></button>'
        '<article class="bd-article"><td>15 min</td><span>12 lines</span><pre>Stats</pre></article>'
        "<a>\n  Stats </a>"
    )
    found = INTERFACE[language].apply(page)
    assert "Toggle" not in found
    assert ">Stats <" not in found
    assert "<td>15 min</td>" in found
    assert "12 lines" not in found
    assert "<pre>Stats</pre>" in found
    assert found.count("window.PID_TEXT=") == 1


@pytest.mark.parametrize("language", INTERFACE)
def test_the_reading_time_is_translated_whole(language):
    title = (
        "About 20 minutes to read this page, or about 26 minutes if you read its 101 lines of code "
        "as well (4,512 words, at a pace for technical reading; the 3 videos are not included)"
    )
    found = html.unescape(INTERFACE[language].translate(title, INTERFACE[language].around))
    thousands = {
        "es": "4\u00a0512",
        "fr": "4\u00a0512",
        "zh_CN": "4,512",
        "ja": "4,512",
        "ko": "4,512",
    }
    assert thousands.get(language, "4.512") in found
    assert {"20", "26", "101", "3"} <= set(re.findall(r"\d+", found))
    assert not re.search(r"\b(about|words|lines|read|not)\b", found)


def test_a_page_brings_the_texts_of_its_own_tools_and_no_others():
    interface = translations.Interface(ROOT, "nl")
    interface.tools = {
        "capability": {"Center the mean": "Gemiddelde centreren"},
        "play": {"Pause": "Pauzeren"},  # capability.js imports play.js
        "bowl": {"Slope": "Helling"},
    }
    tool = '<div class="pid-interactive" data-ask="" data-tool="capability"></div>'
    found = interface.apply(f"<head></head><article>{tool}</article>")
    assert "Gemiddelde centreren" in found and "Pauzeren" in found
    assert "Helling" not in found
    assert "Pauzeren" not in interface.apply("<head></head><article></article>")


@pytest.mark.parametrize(
    "script", sorted(translations.TOOLS.glob("*.js")), ids=lambda path: path.stem
)
def test_a_text_of_a_tool_is_written_out_where_it_is_used(script):
    """tools/translate.py collects the texts from the scripts: t("..."), on one line, no escapes."""
    source = script.read_text(encoding="utf-8")
    if "t } from" in source or ", t," in source or "{ t," in source:
        assert re.findall(r"\bt\((?!\")[^)]{0,40}", source) == []
    for text in re.findall(r'\bt\("([^"]+)"', source):
        assert "\\" not in text, text


def test_every_text_that_a_script_asks_for_is_in_the_table():
    asked = set()
    for script in (ROOT / "_static" / "js").glob("*.js"):
        asked |= set(
            re.findall(r'\bt\(\s*(?:open \? )?"([^"]+)"', script.read_text(encoding="utf-8"))
        )
    assert len(asked) > 40
    assert asked <= set(INTERFACE["es"].script)
