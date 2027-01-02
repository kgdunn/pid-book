# /// script
# requires-python = ">=3.12"
# dependencies = ["anthropic>=2.25,<3", "polib>=1.2", "pydantic>=2"]
# ///
"""Find the paragraphs of the book that have no translation, and have Claude translate them.

    uv run --script tools/translate.py status      # what is missing; sends nothing anywhere
    uv run --script tools/translate.py translate   # needs ANTHROPIC_API_KEY, and costs API credits

Both read the English of today from ``make gettext`` (``_build/locale/``). ``translate`` takes one
language at a time, page by page:

1. Claude gets the brief, the term list and the whole page, in English and as far as it is translated,
   and translates the paragraphs that are missing. So it can follow what a sentence refers to, and use
   the words of the rest of the page.
2. The same checks as in the tests compare equations, links, code and numbers. A paragraph that
   fails goes back once, with the reason.
3. A second request, which does not see the first one, reads the result against the English and the
   page, and returns better text where the meaning or the language is wrong. Its text passes the same
   checks.

A paragraph that still fails stays in English, and the report names it. A page that is new to a
language is written only when all of it is translated. ``.github/workflows/translations.yml`` runs
this every week.
"""

from __future__ import annotations

import argparse
import csv
import re
import sys
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import NamedTuple

import anthropic
import polib
from pydantic import BaseModel, ValidationError
from translation_checks import MARKUP, image_texts, marks, same_numbers

ROOT = Path(__file__).resolve().parents[1]
ENGLISH = ROOT / "_build" / "locale"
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
GROUP = 8_000  # English characters to translate in one request
NO_BREAK = "\u00a0"
CODE = re.compile(r"(`[^`]*`_{0,2}|\|[^|\s][^|]*\|)")
INLINE = re.compile(
    r"(:[\w+.-]+:`[^`]*`|``[^`]*``|`[^`]*`__?|\|[^|\s][^|]*\|"
    r"|\*\*[^*\s](?:[^*]*[^*\s])?\*\*|\*[^*\s](?:[^*]*[^*\s])?\*)"
)


class Gap(NamedTuple):
    """One English paragraph without a translation."""

    page: str
    number: int  # its place in the page's messages
    english: str


class Paragraph(BaseModel):
    number: int
    text: str


class Reply(BaseModel):
    paragraphs: list[Paragraph]


def has_words(english: str) -> bool:
    """Whether a message needs a translation: not an equation, a number or a piece of code."""
    outside = CODE.sub(" ", re.sub(r":[\w+.-]+:(?=`)", " ", english)).replace("\\ ", " ")
    if english == "IE=EmulateIE7" or (
        "`" not in english and re.search(r"\\[a-zA-Z]{2,}|\\\\", outside)
    ):
        return False
    visible = re.sub(r":math:`[^`]*`|``[^`]*``", " ", english)
    visible = re.sub(r":(?:ref|factorial|doc|index):", "", visible)
    return bool(re.search(r"[a-z]{2,}|[A-Z][a-z]+|\b(?:NO|YES|OR|AND|LOW|HIGH|MAX|MIN)\b", visible))


def catalogue(language: str, page: str) -> Path:
    return ROOT / "locale" / language / "LC_MESSAGES" / f"{page}.po"


def translated(language: str, page: str) -> dict[str, str]:
    path = catalogue(language, page)
    return {e.msgid: e.msgstr for e in polib.pofile(str(path)) if e.msgstr} if path.exists() else {}


def english_pages() -> dict[str, list[str]]:
    """Every page of the book with its English messages, in the order of the page."""
    pages = {
        path.relative_to(ENGLISH).with_suffix("").as_posix(): [
            e.msgid for e in polib.pofile(str(path))
        ]
        for path in sorted(ENGLISH.rglob("*.pot"))
    }
    if not pages:
        sys.exit("No English text in _build/locale: run `make gettext` first.")
    return pages


def find_gaps(pages: dict[str, list[str]], language: str) -> list[Gap]:
    gaps = []
    for page, messages in pages.items():
        have = translated(language, page)
        gaps += [
            Gap(page, number, message)
            for number, message in enumerate(messages)
            if has_words(message) and message not in have
        ]
    return gaps


def as_context(page: str, messages: list[str], texts: dict[str, str]) -> str:
    """A whole page for Claude: each paragraph in English, with its translation where there is one."""
    paragraphs = [
        f'<paragraph number="{number}">\n<english>{message}</english>\n'
        + (f"<translation>{texts[message]}</translation>\n" if message in texts else "")
        + "</paragraph>"
        for number, message in enumerate(messages)
        if has_words(message)
    ]
    return f'<page name="{page}">\n' + "\n".join(paragraphs) + "\n</page>"


def with_marks(english: str, language: str) -> str:
    """A table cell without words, such as 1,250.5 or 63%, as the language writes it."""
    if "\\" in english or "_" in english or english == "IE=EmulateIE7":
        return english
    decimal = "." if language in ("es", "zh_CN", "ja", "ko") else ","
    thousands = {"es": NO_BREAK, "fr": NO_BREAK, "zh_CN": ",", "ja": ",", "ko": ","}.get(
        language, "."
    )

    def number(found: re.Match) -> str:
        return "".join({",": thousands, ".": decimal}.get(sign, sign) for sign in found[0])

    parts = CODE.split(english)
    parts[::2] = [re.sub(r"\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+\.\d+", number, p) for p in parts[::2]]
    text = "".join(parts)
    return re.sub(r"(?<=\d)%", f"{NO_BREAK}%", text) if language in ("es", "fr", "de") else text


def write(language: str, page: str, messages: list[str], new: dict[str, str]) -> None:
    """Write a page's catalogue: what it had, with the new texts, and without texts the page lost."""
    path = catalogue(language, page)
    cells = {m: with_marks(m, language) for m in messages if not has_words(m)}
    texts = {m: text for m, text in cells.items() if text != m} | translated(language, page) | new
    file = polib.pofile(str(path), wrapwidth=100) if path.exists() else polib.POFile(wrapwidth=100)
    file.metadata = file.metadata or {
        "Project-Id-Version": "Process Improvement Using Data",
        "Language": language,
        "MIME-Version": "1.0",
        "Content-Type": "text/plain; charset=UTF-8",
        "Content-Transfer-Encoding": "8bit",
    }
    file[:] = [
        polib.POEntry(msgid=m, msgstr=texts[m], occurrences=[(f"{page}.rst", "")])
        for m in messages
        if m in texts
    ]
    path.parent.mkdir(parents=True, exist_ok=True)
    file.save(str(path))


def is_image_text(gap: Gap) -> bool:
    return " ".join(gap.english.split()) in image_texts(gap.page)


def tidy(text: str, language: str, *, plain: bool = False) -> str:
    """Set the no-break spaces of the language, and the ``\\ `` that markup needs beside a letter.

    ``plain`` is for an image description, which has no markup.
    """
    text = re.sub(
        r"(<(?:https?|mailto)[^>`]+>`)_(?!_)", r"\1__", " ".join(text.split("\n")).strip()
    )

    def spaces(part: str) -> str:
        if language in ("es", "fr"):
            part = re.sub(r"(?<=\d) (?=\d{3}(?!\d))", NO_BREAK, part)
        percent = NO_BREAK if language in ("es", "fr", "de") else ""
        part = re.sub(r"(?<=\d)[ \u00a0]?(?=%)", percent, part)
        if language == "fr":
            part = re.sub(r" (?=[;!?»])| (?=:(?:\s|$|\*|\)))|(?<=«) ", NO_BREAK, part)
        return part

    text = "".join(p if i % 2 else spaces(p) for i, p in enumerate(CODE.split(text)))
    if plain:
        return text
    parts = INLINE.split(text)
    for i in range(1, len(parts), 2):
        if re.search(r"[\w\u3000-\u303f\uff00-\uffef)\]}.,;!?%…]$", parts[i - 1]):
            parts[i - 1] += "\\ "
        if re.match(r"[\w\u00a0\u3000-\u303f\uff00-\uffef(\[{]", parts[i + 1]):
            parts[i + 1] = "\\ " + parts[i + 1]
    return re.sub(r"^(\d+|[A-Za-z])([.)]) ", r"\1\\\2 ", "".join(parts))  # "2. x" would be a list


def problems(gap: Gap, text: str, language: str) -> list[str]:
    """What is wrong with a translation that a script can see."""
    found = []
    if not text:
        return ["there is no translation"]
    if marks(text) != marks(gap.english):
        lost, new = Counter(marks(gap.english)), Counter(marks(text))
        found.append(
            f"roles, targets or code differ: lost {[*(lost - new)]}, new {[*(new - lost)]}"
        )
    if not same_numbers(gap.english, text, language):
        found.append("the digits differ from the English")
    if sorted(re.findall(r"<(https?[^>]+)>", text)) != sorted(
        re.findall(r"<(https?[^>]+)>", gap.english)
    ):
        found.append("the web addresses differ")
    for sign in ("**", "``", "`"):
        if text.count(sign) % 2:
            found.append(f"an unpaired {sign}")
    if "\u2014" in text or ("\u2013" in text and "\u2013" not in gap.english):
        found.append("a dash used as punctuation")
    if is_image_text(gap) and MARKUP.search(text) and not MARKUP.search(gap.english):
        found.append("markup in an image description, where it prints as plain characters")
    return found


class Translator:
    """The requests to Claude for one language."""

    def __init__(self, client: anthropic.Anthropic, models: list[str], language: str) -> None:
        self.client, self.models, self.language = client, models, language
        self.tokens: Counter = Counter()
        name = COLUMNS[language]
        with (ROOT / "locale" / "terms.csv").open(encoding="utf-8", newline="") as file:
            terms = "\n".join(f"{r['English']} = {r[name]}" for r in csv.DictReader(file))
        brief = (ROOT / "docs" / "development" / "translation-brief.md").read_text(encoding="utf-8")
        self.system = [
            {
                "type": "text",
                "text": f"{brief}\n\n# Term list, English = {name}\n\n{terms}",
                "cache_control": {"type": "ephemeral"},
            }
        ]

    def ask(self, group: list[Gap], messages: list[dict]) -> tuple[dict[int, str], list[dict]]:
        """Send a conversation; return the texts by number, and the conversation with the reply."""
        with self.client.beta.messages.stream(
            model=self.models[0],
            max_tokens=64_000,
            system=self.system,
            output_config={"effort": "high"},
            output_format=Reply,
            # An older Opus answers when a safety filter stops the newest one by mistake.
            betas=["server-side-fallback-2026-07-01"],
            fallbacks=[{"model": model} for model in self.models[1:]],
            messages=messages,
        ) as stream:
            reply = stream.get_final_message()
        usage = reply.usage
        self.tokens["in"] += usage.input_tokens + (usage.cache_creation_input_tokens or 0)
        self.tokens["cached"] += usage.cache_read_input_tokens or 0
        self.tokens["out"] += usage.output_tokens
        if reply.stop_reason != "end_turn" or reply.parsed_output is None:
            raise ValueError(f"no usable reply: {reply.stop_reason}")
        gaps = {gap.number: gap for gap in group}
        texts = {
            p.number: tidy(p.text, self.language, plain=is_image_text(gaps[p.number]))
            for p in reply.parsed_output.paragraphs
            if p.number in gaps
        }
        return texts, [*messages, {"role": "assistant", "content": reply.content}]

    def question(self, context: str, text: str) -> dict:
        """One message: the page, which the second reader gets again from the cache, and the request."""
        page = {"type": "text", "text": context, "cache_control": {"type": "ephemeral"}}
        return {"role": "user", "content": [page, {"type": "text", "text": text}]}

    def translate(self, group: list[Gap], context: str) -> dict[int, str]:
        numbers = ", ".join(str(gap.number) for gap in group)
        request = (
            f"This page is partly translated into {COLUMNS[self.language]}. Translate these paragraphs "
            f"of it: {numbers}. Use the words that the rest of the page uses. Return each translation "
            "with the number of its paragraph, and write backslashes as the English has them."
        )
        texts, messages = self.ask(group, [self.question(context, request)])
        wrong = self.wrong(group, texts)
        if wrong:
            listed = "\n".join(f"{number}: {'; '.join(why)}" for number, why in wrong.items())
            again = (
                f"A script found these problems. Return only these paragraphs, corrected.\n{listed}"
            )
            texts |= self.ask(group, [*messages, {"role": "user", "content": again}])[0]
        wrong = self.wrong(group, texts)
        return {number: text for number, text in texts.items() if number not in wrong}

    def read_again(self, group: list[Gap], context: str, texts: dict[int, str]) -> dict[int, str]:
        """The second reader: better texts for the paragraphs that need one."""
        listed = "\n\n".join(
            f'<translation number="{number}">{text}</translation>' for number, text in texts.items()
        )
        request = (
            f"Someone else translated these paragraphs of the page into {COLUMNS[self.language]}. Read "
            "each against its English and the rest of the page, as an editor who knows statistics: a "
            "wrong meaning, something missing or added, a wrong term, another word than the page uses, "
            "or a sentence that a native reader would not write. Return the whole corrected paragraph, "
            "with its number, only where a change is needed. Leave out a paragraph that is good as it "
            f"is, and do not change wording only for taste.\n\n{listed}"
        )
        better, _ = self.ask(group, [self.question(context, request)])
        better = {n: text for n, text in better.items() if n in texts and text != texts[n]}
        wrong = self.wrong([gap for gap in group if gap.number in better], better)
        return {number: text for number, text in better.items() if number not in wrong}

    def wrong(self, group: list[Gap], texts: dict[int, str]) -> dict[int, list[str]]:
        found = {
            gap.number: problems(gap, texts.get(gap.number, ""), self.language) for gap in group
        }
        return {number: why for number, why in found.items() if why}


def groups_of(gaps: list[Gap]) -> list[list[Gap]]:
    """The gaps in groups for one request each: of one page, and of at most GROUP characters."""
    groups: list[list[Gap]] = []
    for gap in gaps:
        size = sum(len(g.english) for g in groups[-1]) if groups else 0
        if not groups or groups[-1][0].page != gap.page or size + len(gap.english) > GROUP:
            groups.append([])
        groups[-1].append(gap)
    return groups


def within(gaps: list[Gap], characters: int) -> list[Gap]:
    """The first pages of ``gaps`` that fit the limit of one run: whole pages, and at least one."""
    sizes: dict[str, int] = defaultdict(int)
    for gap in gaps:
        sizes[gap.page] += len(gap.english)
    chosen, total = set(), 0
    for page, size in sizes.items():
        if chosen and total + size > characters:
            break
        chosen.add(page)
        total += size
    return [gap for gap in gaps if gap.page in chosen]


def translate_language(
    client: anthropic.Anthropic,
    models: list[str],
    pages: dict[str, list[str]],
    language: str,
    limit: int,
) -> str:
    """Translate what one language lacks, write its catalogues, and return its part of the report."""
    every = find_gaps(pages, language)
    gaps = within(every, limit)
    claude = Translator(client, models, language)
    done: dict[str, dict[str, str]] = defaultdict(dict)
    corrected, notes = 0, []
    for group in groups_of(gaps):
        page = group[0].page
        context = as_context(page, pages[page], translated(language, page) | done[page])
        try:
            texts = claude.translate(group, context)
            better = claude.read_again(group, context, texts) if texts else {}
        except (ValueError, ValidationError) as error:
            notes.append(f"{len(group)} paragraph(s) of {page}: {error}")
            continue
        except anthropic.APIError as error:  # keep what is paid for; the rest waits a week
            notes.append(f"stopped at {page}: {error}")
            break
        corrected += len(better)
        for number, text in (texts | better).items():
            done[page][pages[page][number]] = text
    written = 0
    for page, new in done.items():
        wanted = [gap.english for gap in gaps if gap.page == page]
        if catalogue(language, page).exists() or all(english in new for english in wanted):
            write(language, page, pages[page], new)
            written += len(new)
    notes += [f"{g.page}: {g.english[:90]}" for g in gaps if g.english not in done[g.page]]
    tokens = claude.tokens
    row = (
        f"| {COLUMNS[language]} | {written} | {corrected} | {len(every) - written} "
        f"| {tokens['in']:,} and {tokens['cached']:,} cached | {tokens['out']:,} |"
    )
    return row, [f"- {COLUMNS[language]}, {note}" for note in notes]


def newest_opus(client: anthropic.Anthropic) -> list[str]:
    """The newest Opus, and the one before it. The service lists its newest models first."""
    models = [
        model.id for model in client.models.list(limit=100) if model.id.startswith("claude-opus")
    ]
    if not models:
        sys.exit("This API key has no Opus model.")
    return models[:2]


def status(pages: dict[str, list[str]], languages: list[str]) -> str:
    """The missing paragraphs as Markdown: a table by page, then their English text."""
    missing: dict[str, dict[str, list[str]]] = defaultdict(lambda: defaultdict(list))
    for language in languages:
        for gap in find_gaps(pages, language):
            missing[gap.page][gap.english].append(language)
    if not missing:
        return "Every paragraph has a translation."
    lines = ["| Page | Paragraphs in English | Languages |", "|---|---|---|"]
    for page, paragraphs in missing.items():
        where = sorted({language for found in paragraphs.values() for language in found})
        lines.append(f"| {page} | {len(paragraphs)} | {len(where)}: {', '.join(where)} |")
    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("what", choices=["status", "translate"])
    parser.add_argument("--languages", nargs="+", default=list(COLUMNS), choices=list(COLUMNS))
    parser.add_argument(
        "--limit",
        type=int,
        default=60_000,
        help="English characters to translate in one run, for each language; the rest waits",
    )
    chosen = parser.parse_args()
    pages = english_pages()
    if chosen.what == "status":
        print(status(pages, chosen.languages))
        return
    languages = [language for language in chosen.languages if find_gaps(pages, language)]
    if not languages:
        print("Every paragraph has a translation.")
        return
    client = anthropic.Anthropic()
    models = newest_opus(client)
    with ThreadPoolExecutor(3) as pool:
        work = [
            pool.submit(translate_language, client, models, pages, language, chosen.limit)
            for language in languages
        ]
        parts = [each.result() for each in work]
    print(
        "| Language | Translated | Corrected by the second reader | Still English | Tokens in | Out |"
    )
    print("|---|---|---|---|---|---|")
    print("\n".join(row for row, _ in parts))
    notes = [note for _, found in parts for note in found]
    if notes:
        print("\nLeft in English:\n\n" + "\n".join(notes))


if __name__ == "__main__":
    main()
