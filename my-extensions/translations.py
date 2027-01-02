"""Editions of the book in other languages, built from the same pages as the English one.

A translated page is a catalogue: ``locale/es/LC_MESSAGES/<page>.po`` holds the paragraphs of
``<page>.rst``, each in English and in Spanish. Equations, code, figures and labels stay in the one
RST file. A paragraph whose English changes no longer matches its translation, so the edition shows
it in English until the catalogue has the new text: a page is never silently out of date.

``tools/build_translations.py`` builds each edition with Sphinx's ``language`` set, and keeps only
the pages that have a catalogue, in ``/pid/es/`` and so on. In an edition, this extension

- sends each link to a page that is not translated to the English page;
- says at the top of every page that it is a trial translation, with a link to the English.

A page that exists in more than one language lists the others, in the English book too: as links
for readers, and as ``hreflang`` tags, by which a search engine offers each reader the page in their
own language. Nothing here runs in the reader's browser, and no reader is redirected.
"""

from __future__ import annotations

import csv
import html
import json
import re
from functools import cache
from pathlib import Path
from typing import NamedTuple

from docutils import nodes


class Edition(NamedTuple):
    """One language of the book."""

    folder: str  # where its pages are, under the book's address; the English book has no folder
    name: str  # the language, in the language itself
    notice: str  # said at the top of each translated page; {english} is the English page's address


#: Every edition by Sphinx's code for its language, in the order the links are shown.
EDITIONS = {
    "en": Edition("", "English", ""),
    "es": Edition(
        "es/",
        "Español",
        'Traducción de prueba de la <a href="{english}">página en inglés</a>, hecha con inteligencia '
        "artificial y aún no revisada por un hablante nativo. Las figuras y los videos están en inglés.",
    ),
    "de": Edition(
        "de/",
        "Deutsch",
        'Probeübersetzung der <a href="{english}">englischen Seite</a>, mit künstlicher Intelligenz '
        "erstellt und noch nicht von einer muttersprachlichen Person geprüft. Abbildungen und Videos "
        "sind auf Englisch.",
    ),
    "fr": Edition(
        "fr/",
        "Français",
        'Traduction d\'essai de la <a href="{english}">page en anglais</a>, faite par intelligence '
        "artificielle et pas encore relue par une personne de langue maternelle française. Les figures "
        "et les vidéos sont en anglais.",
    ),
    "pt_BR": Edition(
        "pt-br/",
        "Português",
        'Tradução experimental da <a href="{english}">página em inglês</a>, feita com inteligência '
        "artificial e ainda não revisada por um falante nativo. As figuras e os vídeos estão em inglês.",
    ),
    "it": Edition(
        "it/",
        "Italiano",
        'Traduzione di prova della <a href="{english}">pagina in inglese</a>, fatta con l\'intelligenza '
        "artificiale e non ancora rivista da una persona di madrelingua italiana. Le figure e i video "
        "sono in inglese.",
    ),
    "nl": Edition(
        "nl/",
        "Nederlands",
        'Proefvertaling van de <a href="{english}">Engelse pagina</a>, gemaakt met kunstmatige '
        "intelligentie en nog niet nagekeken door een moedertaalspreker. De figuren en video's zijn in "
        "het Engels.",
    ),
    "zh_CN": Edition(
        "zh-cn/",
        "简体中文",
        '本页是<a href="{english}">英文页面</a>的试译版，由人工智能翻译，尚未经母语人士审校。图和视频为英文。',
    ),
    "ja": Edition(
        "ja/",
        "日本語",
        'このページは<a href="{english}">英語のページ</a>の試訳です。AI による翻訳で、まだ母語話者の確認を受けていません。'
        "図と動画は英語です。",
    ),
    "ko": Edition(
        "ko/",
        "한국어",
        '이 페이지는 <a href="{english}">영어 페이지</a>의 시험 번역입니다. 인공지능으로 번역했으며 아직 원어민의 검토를 '
        "받지 않았습니다. 그림과 동영상은 영어로 되어 있습니다.",
    ),
}


def pages_of(root: Path, language: str) -> set[str]:
    """The pages of an edition: those with a catalogue, by their path in the book."""
    catalogues = Path(root, "locale", language, "LC_MESSAGES")
    return {
        path.relative_to(catalogues).with_suffix("").as_posix() for path in catalogues.rglob("*.po")
    }


def translated_pages(root: Path) -> list[str]:
    """Every translated page of every edition, by its path under the book's address."""
    return sorted(
        edition.folder + page
        for language, edition in EDITIONS.items()
        for page in pages_of(root, language)
    )


#: The column of ``locale/interface.csv`` and ``locale/terms.csv`` that holds each language.
COLUMNS = {
    "es": "Spanish",
    "fr": "French",
    "de": "German",
    "pt_BR": "Portuguese (Brazil)",
    "it": "Italian",
    "nl": "Dutch",
    "zh_CN": "Chinese (Simplified)",
    "ja": "Japanese",
    "ko": "Korean",
}
TOOLS = Path(__file__).resolve().parents[1] / "_static" / "js" / "interactive"
#: How a language separates thousands, where that is not with a comma.
THOUSANDS = {
    **dict.fromkeys(("es", "fr"), "\u00a0"),
    **dict.fromkeys(("de", "pt_BR", "it", "nl"), "."),
}
#: What splits a page: where the article starts and ends, and what is not text.
APART = re.compile(
    r"(?s)(<article\b[^>]*>|</article>|<pre\b.*?</pre>|<script\b.*?</script>|<style\b.*?</style>)"
)
#: Where a page holds a text of the interface: between two tags, or in one of these attributes.
TEXT = re.compile(r"(?<=>)([^<>]*\S[^<>]*)(?=<)")
ATTRIBUTE = re.compile(
    r'(?<=\s)((?:title|alt|placeholder|data-placeholder|aria-label)=")([^"]+)(?=")'
)


class Interface:
    """The words around the text, in one language: the header, the sidebar, the buttons.

    They come from the theme, from our templates and from our scripts, so no catalogue of a page
    holds them. ``locale/interface.csv`` pairs each with its translations; ``{0}`` stands for what
    changes, such as a number. Its first column says where a text is: ``page`` around the article,
    ``text`` also inside it, ``script`` when a script writes it, ``part`` for a piece of the
    tooltip with the reading time, and ``style`` for the tooltip of the copy button.

    ``locale/tools.csv`` does the same for the interactive tools. Its first column names the scripts
    in ``_static/js/interactive`` that write the text, and a page brings the texts of its own tools only.
    """

    def __init__(self, root: Path, language: str) -> None:
        with Path(root, "locale", "interface.csv").open(encoding="utf-8", newline="") as file:
            rows = [(r["Where"], r["English"], r[COLUMNS[language]]) for r in csv.DictReader(file)]

        def having(place: str) -> list[tuple[str, str]]:
            return [(english, to) for where, english, to in rows if place in where.split()]

        self.inside = [(pattern(english), to) for english, to in having("text")]
        self.around = [(pattern(english), to) for english, to in having("page")] + self.inside
        self.parts = [(pattern(english), to) for english, to in having("part")]
        self.script, self.style = dict(having("script")), dict(having("style"))
        self.thousands = THOUSANDS.get(language, ",")
        self.tools: dict[str, dict[str, str]] = {}
        with Path(root, "locale", "tools.csv").open(encoding="utf-8", newline="") as file:
            for r in csv.DictReader(file):
                for script in r["Where"].split() if r[COLUMNS[language]] else []:
                    self.tools.setdefault(script, {})[r["English"]] = r[COLUMNS[language]]

    def translate(self, text: str, table: list[tuple[re.Pattern, str]]) -> str:
        """One text of a page, as HTML writes it; unchanged when it is not one of the interface."""
        inner = html.unescape(text.strip())
        for english, to in table:
            if found := english.fullmatch(inner):
                return text.replace(text.strip(), html.escape(self.fill(to, found)))
        if self.parts[0][0].match(inner):
            for english, to in self.parts:
                inner = english.sub(lambda found, to=to: self.fill(to, found), inner)
            return html.escape(inner)
        return text

    def fill(self, to: str, found: re.Match) -> str:
        """A translation with what the English text had in its places; 7,321 as the language writes it."""
        return to.format(*(re.sub(r"(?<=\d),(?=\d{3})", self.thousands, g) for g in found.groups()))

    def apply(self, page: str) -> str:
        """A built page with its interface translated, and the texts its scripts need."""
        pieces, table = APART.split(page), self.around
        for i, piece in enumerate(pieces):
            if piece.startswith(("<article", "</article")):
                table = self.inside if piece[1] == "a" else self.around
                continue
            if i % 2 == 0:
                piece = TEXT.sub(lambda found, t=table: self.translate(found[1], t), piece)
            if i % 2 == 0 or "document.write(" in piece:  # the theme writes two buttons by script
                pieces[i] = ATTRIBUTE.sub(
                    lambda found, t=table: found[1] + self.translate(found[2], t), piece
                )
        texts = self.script.copy()
        for tool in set(re.findall(r'<div class="pid-interactive"[^>]*data-tool="([\w-]+)"', page)):
            for script in scripts_of(tool):
                texts |= self.tools.get(script, {})
        return "".join(pieces).replace("</head>", self.head(texts) + "</head>", 1)

    def head(self, texts: dict[str, str]) -> str:
        """What a page needs in its head: the texts of the scripts, and of the copy button."""
        texts = json.dumps(texts, ensure_ascii=False).replace("</", "<\\/")
        copy, copied = self.style["Copy"], self.style["Copied!"]
        return (
            f"<script>window.PID_TEXT={texts}</script>\n"
            f'<style>.copybtn::after{{content:"{copy}"!important}}'
            f'.copybtn.success::after{{content:"{copied}"!important}}</style>\n'
        )


@cache
def scripts_of(tool: str) -> frozenset[str]:
    """A tool's script and every script that it imports, by name."""
    found, waiting = set(), [tool]
    while waiting:
        name = waiting.pop()
        found.add(name)
        source = (TOOLS / f"{name}.js").read_text(encoding="utf-8")
        waiting += set(re.findall(r'from "\./([\w-]+)\.js"', source)) - found
    return frozenset(found)


def pattern(english: str) -> re.Pattern:
    """Match a text of the interface: any white space for a space, anything for ``{0}``."""
    words = re.split(r"(\{\d\}|\s+)", english)
    return re.compile(
        "".join("(.+?)" if w[:1] == "{" else r"\s+" if w.isspace() else re.escape(w) for w in words)
    )


def link_to_english(builder, pages: set[str]) -> None:
    """Make ``builder`` link to the English edition, one folder up, for a page not in ``pages``."""
    own = builder.get_target_uri

    def target(docname: str, typ: str | None = None) -> str:
        uri = own(docname, typ)
        return uri if docname in pages else f"../{uri}"

    builder.get_target_uri = target


def tag(language: str) -> str:
    """The language tag HTML uses for Sphinx's code: ``pt-BR`` for ``pt_BR``."""
    return language.replace("_", "-")


def language_links(page: str, current: str, languages: list[str]) -> str:
    """The row of links between the editions of one page; the edition being read is not a link."""
    to_book = "../" * (EDITIONS[current].folder + page).count("/")
    items = []
    for language in languages:
        edition, lang = EDITIONS[language], tag(language)
        if language == current:
            items.append(f'<span lang="{lang}" aria-current="true">{edition.name}</span>')
        else:
            address = html.escape(f"{to_book}{edition.folder}{page}")
            items.append(f'<a lang="{lang}" hreflang="{lang}" href="{address}">{edition.name}</a>')
    return (
        '<nav class="pid-languages d-print-none" aria-label="Languages" data-pagefind-ignore>'
        + " ".join(items)
        + "</nav>\n"
    )


def hreflang_tags(page: str, languages: list[str], book: str) -> str:
    """The ``<link>`` tags that name each edition of a page; ``book`` is the book's address."""
    versions = [(tag(language), EDITIONS[language].folder) for language in languages]
    versions.append(("x-default", ""))
    return "".join(
        f'<link rel="alternate" hreflang="{lang}" href="{html.escape(book + folder + page)}" />\n'
        for lang, folder in versions
    )


def notice(page: str, language: str) -> str:
    """What a translated page says first: that it is a trial, and where the English page is."""
    english = html.escape("../" * (EDITIONS[language].folder + page).count("/") + page)
    text = EDITIONS[language].notice.format(english=english)
    return f'<p class="pid-translation-notice" data-pagefind-ignore>{text}</p>\n'


def _prepare(app) -> None:
    """Read which pages each edition has; in an edition, set its address and its links."""
    language = app.config.language
    app.pid_editions = {code: pages_of(app.srcdir, code) for code in EDITIONS}
    app.pid_book = app.config.html_baseurl
    if language != "en" and app.builder.format == "html":
        app.config.html_baseurl += EDITIONS[language].folder
        app.builder.search = False  # Pagefind indexes every edition; Sphinx's own index is English
        link_to_english(app.builder, app.pid_editions[language])


# The words of an equation, without its subscripts and superscripts.
WORDS = re.compile(r"(?<![_^])(?<![_^]\{)\\text\{[^{}$]*\}")


def _accented_words(app, doctree, docname: str) -> None:
    """Draw the words of an equation in one font: the one for equations has no ç or é, and shows them smaller.

    It is a font that every device has. MathJax measures a word at once, when the font of the page may
    still be on its way.
    """
    for node in doctree.findall(lambda n: isinstance(n, (nodes.math, nodes.math_block))):
        equation = node.astext()
        if re.search(r"[À-ÖØ-öø-ÿŒœ]", equation):
            serif = r"\\style{font-family: Times New Roman, Times, serif}{\g<0>}"
            node.children = [nodes.Text(WORDS.sub(serif, equation))]


def _add_links(app, pagename: str, templatename: str, context: dict, doctree) -> None:
    current = app.config.language
    # For the templates: the way from this edition to the files only the English book holds
    # (the search index, the PDF), and the name the readership data has for this page.
    context["pid_to_book"] = "../" if current != "en" else ""
    context["pid_folder"] = EDITIONS[current].folder
    languages = [code for code in EDITIONS if code == "en" or pagename in app.pid_editions[code]]
    if doctree is None or len(languages) == 1:
        return
    top = language_links(pagename, current, languages)
    if current != "en":
        top += notice(pagename, current)
    context["body"] = top + context["body"]
    if app.pid_book:
        tags = hreflang_tags(pagename, languages, app.pid_book)
        context["metatags"] = context.get("metatags", "") + tags


def setup(app):
    app.connect("builder-inited", _prepare)
    app.connect("doctree-resolved", _accented_words)
    app.connect("html-page-context", _add_links)
    return {"version": "1.0", "parallel_read_safe": True, "parallel_write_safe": True}
