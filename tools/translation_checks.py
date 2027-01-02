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
    roles = []
    for role, body in ROLE.findall(text):
        target = None if role == "math" else TARGET.search(body)  # an equation may hold "K < N"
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
