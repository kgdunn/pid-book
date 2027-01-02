# /// script
# requires-python = ">=3.12"
# dependencies = ["anthropic>=2.25,<3", "polib>=1.2", "pydantic>=2"]
# ///
"""Find the paragraphs of the book that have no translation, and have Claude translate them.

    uv run --script tools/translate.py status      # what is missing; sends nothing anywhere
    uv run --script tools/translate.py translate   # needs ANTHROPIC_API_KEY, and costs API credits
    uv run --script tools/translate.py review      # the same: a second reading of what is translated

All read the English of today from ``make gettext`` (``_build/locale/``). ``translate`` takes one
language at a time, page by page:

1. Claude gets the brief, the term list and the paragraphs around each one that is missing, in English
   and as far as they are translated, and translates what is missing. So it can follow what a sentence
   refers to, and use the words of the page. (Whole pages made a run of 11 pages cost about 11 dollars.)
2. The same checks as in the tests compare equations, links, code and numbers. A paragraph that
   fails goes back once, with the reason.
3. A second request, which does not see the first one, reads the result against the English and the
   page, and returns better text where the meaning or the language is wrong. Its text passes the same
   checks.

A paragraph that still fails stays in English, and the report names it. A page that is new to a
language is written only when all of it is translated. ``.github/workflows/translations.yml`` runs
this every week.

The same goes for two tables of short texts, which count as a page each: ``locale/interface.csv``, the
words around the pages, and ``locale/tools.csv``, the texts of the interactive tools. The second one is
collected from the scripts: every ``t("...")`` in ``_static/js/interactive`` has a row.

Both readers also name the slips that they notice in the English. ``_build/english.md`` lists them;
nothing changes the English by itself.

``review`` has the second reader go through pages that are translated already. It is sent as one batch,
which costs half as much and takes up to a day, mostly less than an hour. ``_build/corrections.md`` lists
each correction with its reason.
"""

from __future__ import annotations

import argparse
import csv
import re
import sys
import time
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Lock
from typing import NamedTuple

import anthropic
import polib
from anthropic.types.message_create_params import MessageCreateParamsNonStreaming
from anthropic.types.messages.batch_create_params import Request
from pydantic import BaseModel, ValidationError
from translation_checks import (
    MARKUP,
    image_texts,
    is_equation,
    marks,
    same_equation,
    same_numbers,
    split_equation,
)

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
TOOLS = "locale/tools.csv"
TABLES = ("locale/interface.csv", TOOLS)
WRITING = Lock()  # the languages are translated side by side, and share the tables
AROUND = 8  # paragraphs before and after a missing one that Claude gets as context
GROUP = 8_000  # English characters to translate in one request
REVIEW = 24_000  # and to read: most pages in one request, since each request holds the whole page
NO_BREAK = "\u00a0"
#: What the second reader looks for.
READ = (
    "Read each against its English and the rest of the page, as an editor who knows statistics: a wrong "
    "meaning, something missing or added, a wrong term, another word than the page uses, or a sentence "
    "that a native reader would not write. Return the whole corrected paragraph, with its number, only "
    "where a change is needed. Leave out a paragraph that is good as it is, and do not change wording "
    "only for taste."
)
#: What both readers say about the English, which only the author changes.
SLIPS = (
    " If the English itself has a clear slip (grammar, a wrong term, a number or a statement that the "
    "rest of the page contradicts), name it in `english`: the number of the paragraph, its words, what "
    "is wrong and what you suggest. Leave out matters of style. Usually there is none."
)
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


class Slip(BaseModel):
    """Something wrong in the English."""

    number: int
    words: str
    wrong: str
    suggestion: str


class Reply(BaseModel):
    paragraphs: list[Paragraph]
    english: list[Slip]


class Correction(Paragraph):
    why: str


class Corrections(BaseModel):
    paragraphs: list[Correction]
    english: list[Slip]


def has_words(english: str) -> bool:
    """Whether a message needs a translation: not a number, a piece of code or an equation in symbols."""
    if english == "IE=EmulateIE7":
        return False
    if is_equation(english):
        return bool(split_equation(english)[1])
    if any(split_equation(equation)[1] for equation in re.findall(r":math:`([^`]*)`", english)):
        return True
    visible = re.sub(r":math:`[^`]*`|``[^`]*``", " ", english)
    visible = re.sub(r":(?:ref|factorial|doc|index):", "", visible)
    return bool(re.search(r"[a-z]{2,}|[A-Z][a-z]+|\b(?:NO|YES|OR|AND|LOW|HIGH|MAX|MIN)\b", visible))


def catalogue(language: str, page: str) -> Path:
    return ROOT / (page if page in TABLES else f"locale/{language}/LC_MESSAGES/{page}.po")


def table(page: str) -> list[dict[str, str]]:
    """The rows of a table of texts; those of the tools are what their scripts say today."""
    with (ROOT / page).open(encoding="utf-8", newline="") as file:
        rows = list(csv.DictReader(file))
    if page != TOOLS:
        return rows
    have = {row["English"]: row for row in rows}
    found: dict[str, list[str]] = defaultdict(list)
    for script in sorted((ROOT / "_static" / "js" / "interactive").glob("*.js")):
        for text in dict.fromkeys(
            re.findall(r'\bt\("([^"]+)"', script.read_text(encoding="utf-8"))
        ):
            found[text].append(script.stem)
    empty = dict.fromkeys(COLUMNS.values(), "")
    return [
        empty | have.get(text, {}) | {"Where": " ".join(scripts), "English": text}
        for text, scripts in found.items()
    ]


def write_table(page: str, language: str, new: dict[str, str]) -> None:
    with WRITING:
        rows = table(page)
        for row in rows:
            row[COLUMNS[language]] = new.get(row["English"], row[COLUMNS[language]])
        with (ROOT / page).open("w", encoding="utf-8", newline="") as file:
            writer = csv.DictWriter(
                file, ["Where", "English", *COLUMNS.values()], lineterminator="\n"
            )
            writer.writeheader()
            writer.writerows(rows)


def translated(language: str, page: str) -> dict[str, str]:
    if page in TABLES:
        column = COLUMNS[language]
        return {row["English"]: row[column] for row in table(page) if row[column]}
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
    return pages | {page: [row["English"] for row in table(page)] for page in TABLES}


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


def as_context(
    page: str, messages: list[str], texts: dict[str, str], near: list[int] | None = None
) -> str:
    """A page for Claude: each paragraph in English, with its translation where there is one.

    With ``near``, only the paragraphs around those numbers, of all that have words.
    """
    numbers = [number for number, message in enumerate(messages) if has_words(message)]
    if near is not None:
        places = [numbers.index(number) for number in near]
        numbers = [n for i, n in enumerate(numbers) if any(abs(i - p) <= AROUND for p in places)]
    where = (
        {row["English"]: f' of="{row["Where"]}"' for row in table(page)} if page in TABLES else {}
    )
    paragraphs = [
        f'<paragraph number="{number}"{where.get(message, "")}>\n<english>{message}</english>\n'
        + (f"<translation>{texts[message]}</translation>\n" if message in texts else "")
        + "</paragraph>"
        for number, message in ((number, messages[number]) for number in numbers)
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
    if page in TABLES:
        return write_table(page, language, new)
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


def is_plain(gap: Gap) -> bool:
    """Whether the text has no markup: an image description, or a text of a table."""
    return gap.page in TABLES or " ".join(gap.english.split()) in image_texts(gap.page)


def tidy(text: str, language: str, *, plain: bool = False) -> str:
    """Set the no-break spaces of the language, and the ``\\ `` that markup needs beside a letter.

    ``plain`` is for a text without markup.
    """
    if is_equation(text):
        return text
    text = re.sub(r"(<(?:https?|mailto)[^>`]+>`)_(?!_)", r"\1__", " ".join(text.split("\n")))

    def spaces(part: str) -> str:
        if language in ("es", "fr"):
            part = re.sub(r"(?<=\d) (?=\d{3}(?!\d))", NO_BREAK, part)
        percent = NO_BREAK if language in ("es", "fr", "de") else ""
        part = re.sub(r"(?<=[\d}])[ \u00a0]?(?=%)", percent, part)
        if language == "de":
            part = re.sub(r"\b([zdui])\. (?=[BhadÄ]\.)", rf"\1.{NO_BREAK}", part)  # z. B.
        if language == "fr":
            part = re.sub(r" (?=[;!?»])| (?=:(?:\s|$|\*|\)))|(?<=«) ", NO_BREAK, part)
        return part

    text = "".join(p if i % 2 else spaces(p) for i, p in enumerate(CODE.split(text)))
    if plain:
        return text
    text = text.strip()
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
    if is_equation(gap.english):
        same = same_equation(gap.english, text)
        return (
            []
            if same
            else ["the equation differs in more than its words, or a word has another sign"]
        )
    if marks(text) != marks(gap.english):
        lost, new = Counter(marks(gap.english)), Counter(marks(text))
        found.append(
            f"roles, targets or code differ: lost {[*(lost - new)]}, new {[*(new - lost)]}"
        )
    places = r"\{\d\}|<[a-z/][^>]*>" if gap.page in TABLES else r"\{\d\}"
    if sorted(re.findall(places, text)) != sorted(re.findall(places, gap.english)):
        found.append("the places for values, such as {0}, or the tags differ")
    if gap.page == TOOLS and '"' in text:
        found.append("a straight double quote, which ends an attribute in the script")
    as_written = "en" if gap.page == TOOLS and language not in ("zh_CN", "ja", "ko") else language
    if not same_numbers(gap.english, text, as_written):  # a tool prints its own numbers as 0.94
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
    if is_plain(gap) and MARKUP.search(text) and not MARKUP.search(gap.english):
        found.append("markup where it prints as plain characters")
    return found


class Translator:
    """The requests to Claude for one language."""

    def __init__(self, client: anthropic.Anthropic, models: list[str], language: str) -> None:
        self.client, self.models, self.language = client, models, language
        self.tokens: Counter = Counter()
        self.slips: list[tuple[str, Slip]] = []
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
        self.slips += [(group[0].page, slip) for slip in reply.parsed_output.english]
        gaps = {gap.number: gap for gap in group}
        texts = {
            p.number: tidy(p.text, self.language, plain=is_plain(gaps[p.number]))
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
            f"of it: {numbers}. Use the words that the rest of the page uses. In a table of short texts, "
            "`of` names the tool or the place that shows the text, and {0} stands for a value: put it "
            "where the language wants it, and keep a label short; a tool writes numbers as 0.94. Return each translation "
            f"with the number of its paragraph, and write backslashes as the English has them.{SLIPS}"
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
            f"Someone else translated these paragraphs of the page into {COLUMNS[self.language]}. "
            f"{READ}{SLIPS}\n\n{listed}"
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


def groups_of(gaps: list[Gap], most: int = GROUP) -> list[list[Gap]]:
    """The gaps in groups for one request each: of one page, and of at most ``most`` characters."""
    groups: list[list[Gap]] = []
    for gap in gaps:
        size = sum(len(g.english) for g in groups[-1]) if groups else 0
        if not groups or groups[-1][0].page != gap.page or size + len(gap.english) > most:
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
) -> tuple[str, list[str], list[tuple[str, Slip]]]:
    """Translate what one language lacks and write its catalogues.

    Returns its row of the report, its notes, and the slips in the English that it came across.
    """
    every = find_gaps(pages, language)
    gaps = within(every, limit)
    claude = Translator(client, models, language)
    done: dict[str, dict[str, str]] = defaultdict(dict)
    corrected, notes = 0, []
    for group in groups_of(gaps):
        page = group[0].page
        near = None if page in TABLES else [gap.number for gap in group]
        context = as_context(page, pages[page], translated(language, page) | done[page], near)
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
    return row, [f"- {COLUMNS[language]}, {note}" for note in notes], claude.slips


def write_slips(slips: list[tuple[str, Slip]], pages: dict[str, list[str]]) -> None:
    """List the slips in the English, those that most readers named first."""
    path = ROOT / "_build" / "english.md"
    path.parent.mkdir(exist_ok=True)
    path.unlink(missing_ok=True)
    named: dict[tuple[str, int], list[Slip]] = defaultdict(list)
    for page, slip in slips:
        if 0 <= slip.number < len(pages.get(page, [])):
            named[page, slip.number].append(slip)
    if not named:
        return
    lines = [
        "Readers of the translations noticed these places in the English. Nothing was changed.",
        "",
    ]
    for (page, _), found in sorted(named.items(), key=lambda item: -len(item[1])):
        first, times = found[0], f" (named {len(found)} times)" if len(found) > 1 else ""
        lines += [
            f'- [ ] **{page}**{times}: "{first.words}"',
            f"  {first.wrong} Suggestion: {first.suggestion}",
        ]
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def as_batch(
    client: anthropic.Anthropic, model: str, pages: dict[str, list[str]], languages: list[str]
) -> tuple[list[Request], dict[str, tuple[str, list[Gap]]]]:
    """The requests of a second reading, and the language and paragraphs that each is about."""
    requests, about = [], {}
    form = {"type": "json_schema", "schema": anthropic.transform_schema(Corrections)}
    for language in languages:
        reader = Translator(client, [model], language)
        for page, messages in pages.items():
            texts = translated(language, page)
            context = as_context(page, messages, texts)
            there = [Gap(page, n, m) for n, m in enumerate(messages) if has_words(m) and m in texts]
            for group in groups_of(there, REVIEW):
                numbers = ", ".join(str(gap.number) for gap in group)
                request = (
                    f"Someone else translated this page into {COLUMNS[language]}. Check these paragraphs "
                    f"of it: {numbers}. {READ} Say in a few English words why. Write backslashes as the "
                    f"translation has them.{SLIPS}"
                )
                name = f"{language}-{len(requests)}"
                about[name] = (language, group)
                requests.append(
                    Request(
                        custom_id=name,
                        params=MessageCreateParamsNonStreaming(
                            model=model,
                            max_tokens=32_000,
                            system=reader.system,
                            output_config={"effort": "high", "format": form},
                            # Not marked for the cache: most pages are sent once only.
                            messages=[
                                {
                                    "role": "user",
                                    "content": [
                                        {"type": "text", "text": context},
                                        {"type": "text", "text": request},
                                    ],
                                }
                            ],
                        ),
                    )
                )
    return requests, about


def review(
    client: anthropic.Anthropic,
    model: str,
    pages: dict[str, list[str]],
    languages: list[str],
    batch: str | None,
) -> str:
    """Have the second reader go through ``pages``; write its corrections, and return the report.

    ``batch`` is the name of a batch that an earlier run sent and did not wait for: its results stay
    for 29 days, so nothing is paid twice.
    """
    requests, about = as_batch(client, model, pages, languages)
    if not batch:
        batch = client.messages.batches.create(requests=requests).id
    print(f"{len(requests)} requests in batch {batch}", file=sys.stderr, flush=True)
    while client.messages.batches.retrieve(batch).processing_status != "ended":
        time.sleep(30)
    counts: dict[str, Counter] = defaultdict(Counter)
    new: dict[tuple[str, str], dict[str, str]] = defaultdict(dict)
    details, slips = [], []
    for result in client.messages.batches.results(batch):
        language, group = about[result.custom_id]
        count = counts[language]
        if result.result.type != "succeeded":
            count["unread"] += len(group)
            continue
        reply = result.result.message
        count["in"] += reply.usage.input_tokens + (reply.usage.cache_creation_input_tokens or 0)
        count["cached"] += reply.usage.cache_read_input_tokens or 0
        count["out"] += reply.usage.output_tokens
        try:
            text = next(block.text for block in reversed(reply.content) if block.type == "text")
            found = Corrections.model_validate_json(text)
        except (StopIteration, ValidationError):
            count["unread"] += len(group)
            continue
        count["read"] += len(group)
        slips += [(group[0].page, slip) for slip in found.english]
        gaps = {gap.number: gap for gap in group}
        for correction in found.paragraphs:
            gap = gaps.get(correction.number)
            if gap is None:
                continue
            old = translated(language, gap.page)[gap.english]
            better = tidy(correction.text, language, plain=is_plain(gap))
            wrong = problems(gap, better, language)
            if better == old:
                continue
            count["refused" if wrong else "corrected"] += 1
            if not wrong:
                new[language, gap.page][gap.english] = better
            details.append(
                f"## {COLUMNS[language]}, {gap.page}\n\n"
                f"{'NOT USED, ' + '; '.join(wrong) + '. ' if wrong else ''}{correction.why}\n\n"
                f"- English: {gap.english}\n- Before: {old}\n- After: {better}\n"
            )
    for (language, page), texts in new.items():
        write(language, page, pages[page], texts)
    write_slips(slips, pages)
    path = ROOT / "_build" / "corrections.md"
    path.parent.mkdir(exist_ok=True)
    path.write_text("\n".join(details), encoding="utf-8")
    lines = [
        "| Language | Read | Corrected | Refused by the checks | Not read | Tokens in | Out |",
        "|---|---|---|---|---|---|---|",
    ]
    for language, c in counts.items():
        lines.append(
            f"| {COLUMNS[language]} | {c['read']} | {c['corrected']} | {c['refused']} | {c['unread']} "
            f"| {c['in']:,} and {c['cached']:,} cached | {c['out']:,} |"
        )
    return "\n".join(lines)


def newest(client: anthropic.Anthropic, family: str) -> list[str]:
    """The newest model of a family, and the one before it. The service lists its newest first."""
    models = [m.id for m in client.models.list(limit=100) if m.id.startswith(f"claude-{family}")]
    if not models:
        sys.exit(f"This API key has no {family} model.")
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
    parser.add_argument("what", choices=["status", "translate", "review"])
    parser.add_argument("--languages", nargs="+", default=list(COLUMNS), choices=list(COLUMNS))
    parser.add_argument(
        "--limit",
        type=int,
        default=60_000,
        help="English characters to translate in one run, for each language; the rest waits",
    )
    parser.add_argument("--pages", nargs="+", help="review only these pages, or folders of pages")
    parser.add_argument(
        "--model",
        choices=["opus", "fable"],
        default="opus",
        help="review: the newest of this family",
    )
    parser.add_argument("--batch", help="review: collect this batch of an earlier run")
    chosen = parser.parse_args()
    pages = english_pages()
    if chosen.what == "status":
        print(status(pages, chosen.languages))
        return
    if chosen.what == "review":
        client = anthropic.Anthropic()
        wanted = [name.strip("/") for name in chosen.pages or []]
        some = {
            page: messages
            for page, messages in pages.items()
            if not wanted or any(f"{page}/".startswith(f"{name}/") for name in wanted)
        }
        if not some:
            sys.exit(f"No page has one of these names: {', '.join(wanted)}")
        print(review(client, newest(client, chosen.model)[0], some, chosen.languages, chosen.batch))
        return
    languages = [language for language in chosen.languages if find_gaps(pages, language)]
    if not languages:
        print("Every paragraph has a translation.")
        return
    client = anthropic.Anthropic()
    models = newest(client, "opus")
    with ThreadPoolExecutor(len(languages)) as pool:
        work = [
            pool.submit(translate_language, client, models, pages, language, chosen.limit)
            for language in languages
        ]
        parts = [each.result() for each in work]
    print(
        "| Language | Translated | Corrected by the second reader | Still English | Tokens in | Out |"
    )
    print("|---|---|---|---|---|---|")
    print("\n".join(row for row, _, _ in parts))
    write_slips([slip for _, _, found in parts for slip in found], pages)
    notes = [note for _, found, _ in parts for note in found]
    if notes:
        print("\nLeft in English:\n\n" + "\n".join(notes))


if __name__ == "__main__":
    main()
