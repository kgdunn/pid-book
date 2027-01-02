"""What a translated paragraph must keep of the English one: its equations, links, code and numbers.

The tests check every catalogue in ``locale/`` with these functions, and ``tools/translate.py`` checks
each new translation with them before it writes one.
"""

from __future__ import annotations

import re
from collections import Counter
from functools import cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

ROLE = re.compile(r":([\w+.-]+):`([^`]*)`")
TARGET = re.compile(r"<([^<>]+)>$")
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
#: Languages that write the months, and many numbers that English spells out, in digits.
DIGITS_FOR_WORDS = ("zh_CN", "ja", "ko")
MILLION = re.compile(r"(\d+(?:\.\d+)?) million")
TEN_THOUSAND = re.compile(r"(\d+(?:\.\d+)?) ?[万만]")
WORDS = (
    "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen "
    "sixteen seventeen eighteen nineteen twenty"
).split()
ORDINALS = "zeroth first second third fourth fifth sixth seventh eighth ninth tenth".split()
MONTHS = "- jan feb mar apr may jun jul aug sep oct nov dec".split()


def unescaped(found: re.Match) -> str:
    return {"n": "\n", "t": "\t"}.get(found[1], found[1])


def messages(path: Path) -> list[tuple[str, str]]:
    """The (English, translation) pairs of a catalogue, without the header and the gaps."""
    pairs = []
    for block in re.split(r"\n\s*\n", path.read_text(encoding="utf-8")):
        found = re.search(r'^msgid ((?:".*"\n?)+)msgstr ((?:".*"\n?)+)', block, re.M)
        if found:
            english, text = (
                re.sub(r"\\(.)", unescaped, "".join(re.findall(r'"(.*)"', part)))
                for part in found.groups()
            )
            if english and text:
                pairs.append((english, text))
    return pairs


#: A text in an equation, and what in it is a symbol, a unit or an abbreviation and stays English.
WORDS_OF_EQUATION = re.compile(r"\\(?:text|mathrm|textrm|textbf|textit|mbox)\s*\{")
SYMBOL = re.compile(
    r"[A-Z\W\d_]*|.?[A-Z]{2,}\S*|Var|Cov|Corr|RegSS|trace|Fri|Sat|pH|Temp9|df|det|tr|rank|sign|mad|var|rpm"
    r"|[~\s]*(?:pp[bm]|seconds|mol|kg|kPa/K|J/\(mol\.K\)|Pa\.s)"
)


def is_equation(message: str) -> bool:
    """Whether a message of a catalogue is an equation on its own line, and not a paragraph."""
    return "`" not in message and bool(
        re.search(r"\\[a-zA-Z]{2,}|\\\\", message.replace("\\ ", " "))
    )


# The "th" of "the i-th row". A translation writes it after the equation, in its own way, or not at all.
ORDINAL = re.compile(r"\^(\{)?\\text\{(?:th|st|nd|rd)\}(?(1)\})")


def split_equation(equation: str) -> tuple[str, list[str]]:
    """An equation without its words, and the words: those that a reader reads as text.

    A subscript, a symbol, a unit and an abbreviation are part of the equation. What stands under a
    horizontal brace is written as a subscript, but it is read as text. An ordinal is left out.
    """
    equation = ORDINAL.sub("", equation)
    frame, words, braces, i = "", [], [], 0
    labelled = -1  # where the last horizontal brace ends
    while i < len(equation):
        found = WORDS_OF_EQUATION.match(equation, i)
        before = equation[:i].rstrip()
        script = before.endswith(("_", "^")) and len(before[:-1].rstrip()) != labelled
        if found:
            end, depth = found.end(), 1
            while end < len(equation) and depth:
                depth += {"{": 1, "}": -1}.get(equation[end], 0)
                end += 1
            inside = equation[found.end() : end - 1]
            if (
                script
                or any(inside_script for inside_script, _ in braces)
                or SYMBOL.fullmatch(inside.strip())
            ):
                frame += equation[i:end]
            else:
                frame += found[0] + "}"
                words.append(inside)
            i = end
            continue
        if equation[i] == "{" and equation[i - 1 : i] != "\\":
            braces.append((script, before.endswith((r"\underbrace", r"\overbrace"))))
        elif equation[i] == "}" and equation[i - 1 : i] != "\\" and braces:
            if braces.pop()[1]:
                labelled = i + 1
        frame += equation[i]
        i += 1
    return re.sub(r"\s+", " ", frame).strip(), words


def same_equation(english: str, text: str) -> bool:
    """Whether two equations differ in their words only, and the words hold the same signs."""
    (frame, words), (other, translated) = split_equation(english), split_equation(text)
    blank = [
        re.findall(r"\n\s*\n", part.strip()) for part in (english, text)
    ]  # it starts a new line
    return (
        frame == other
        and len(blank[0]) == len(blank[1])
        and len(words) == len(translated)
        and all(
            sorted(re.findall(r"\d+|[\\$%&#_{}]", a)) == sorted(re.findall(r"\d+|[\\$%&#_{}]", b))
            and b.strip()
            for a, b in zip(words, translated, strict=True)
        )
    )


def marks(text: str) -> list[str]:
    """The equations, link targets, substitutions and code of a paragraph, in no particular order.

    Of an equation, without its words: those are translated. Their digits stay.
    """
    roles = []
    for role, body in ROLE.findall(text):
        if role == "math":  # it may hold "K < N"
            frame, words = split_equation(body)
            roles.append("".join([f"math:{frame}", *sorted(re.findall(r"\d+", " ".join(words)))]))
            continue
        target = TARGET.search(body)
        roles.append(f"{role}:{(target[1] if target else body).strip()}")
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


def spelled_out(english: str) -> set[str]:
    """The numbers a paragraph has as words, in digits: "9" for nine or ninth, "1" for January."""
    found = re.findall(r"[a-z]+", english.lower())
    words = {word.removeprefix("non").removesuffix("s") for word in found}  # nonzero, a row of ones
    return {
        str(names.index(word))
        for word in words
        for names, word in ((WORDS, word), (ORDINALS, word), (MONTHS, word[:3]))
        if word in names
    }


def same_numbers(english: str, text: str, language: str) -> bool:
    """Whether a translation has the numbers of the English, written as its language writes them."""
    english = re.sub(r"(?<=\d) (?=\d{3}(?!\d))", ",", english)  # 18 743 is one number
    if language in DIGITS_FOR_WORDS and MILLION.search(english):  # 8 million is 800 万
        english = MILLION.sub(lambda found: f"{float(found[1]) * 1e6:.0f}", english)
        text = TEN_THOUSAND.sub(lambda found: f"{float(found[1]) * 1e4:.0f}", text)
    expected, got = Counter(numbers(english, "en")), Counter(numbers(text, language))
    if language in DIGITS_FOR_WORDS:
        allowed = spelled_out(english)
        got -= Counter({n: count for n, count in (got - expected).items() if n in allowed})
    return got == expected


#: An image's description (``:alt:``), with its continuation lines; and the markup it cannot hold.
IMAGE_TEXT = re.compile(r":alt: (.*(?:\n[ \t]+(?!:)\S.*)*)")
MARKUP = re.compile(r"\*|``|\\ |:\w+:`")


@cache
def image_texts(page: str) -> set[str]:
    source = (ROOT / f"{page}.rst").read_text(encoding="utf-8")
    return {re.sub(r"\s+", " ", text).strip() for text in IMAGE_TEXT.findall(source)}
