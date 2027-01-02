"""The weekly translation (tools/translate.py), with Claude's replies made up: no request is sent."""

from types import SimpleNamespace

import pytest

pytest.importorskip("anthropic")
pytest.importorskip("polib")
import translate

PAGE = "process-monitoring/shewhart-charts"
ENGLISH = ["The limit is :math:`3\\sigma`, or 2.5%.", "See 1,250 runs.", "0.25", "Third paragraph."]


@pytest.fixture
def book(tmp_path, monkeypatch):
    """A folder with one page, of which the first paragraph is translated into German."""
    monkeypatch.setattr(translate, "ROOT", tmp_path)
    monkeypatch.setattr(translate, "image_texts", lambda page: set())
    translate.write("de", PAGE, ENGLISH[:1], {ENGLISH[0]: "Die Grenze ist :math:`3\\sigma`."})
    return {PAGE: ENGLISH}


def claude(monkeypatch, *replies: dict[int, str]) -> list:
    """Answer each request with the next of ``replies``; the list collects what was sent."""
    sent, waiting = [], list(replies)

    def ask(self, group, messages):
        sent.append(messages[-1]["content"])
        texts = {i: translate.tidy(text, self.language) for i, text in waiting.pop(0).items()}
        return texts, [*messages, {"role": "assistant", "content": "..."}]

    def start(self, client, models, language):
        self.language, self.tokens = language, {"in": 0, "cached": 0, "out": 0}

    monkeypatch.setattr(translate.Translator, "ask", ask)
    monkeypatch.setattr(translate.Translator, "__init__", start)
    return sent


def run(book, language="de", limit=60_000):
    return translate.translate_language(None, [], book, language, limit)


def test_only_the_paragraphs_without_a_translation_are_asked_for(book, monkeypatch):
    sent = claude(monkeypatch, {1: "Siehe 1.250 Läufe.", 3: "Dritter Absatz."}, {})
    run(book)
    assert "paragraphs of it: 1, 3." in sent[0][1]["text"]
    assert translate.translated("de", PAGE) == {
        ENGLISH[0]: "Die Grenze ist :math:`3\\sigma`.",
        ENGLISH[1]: "Siehe 1.250 Läufe.",
        "0.25": "0,25",
        ENGLISH[3]: "Dritter Absatz.",
    }


def test_both_readers_get_the_whole_page_and_what_is_translated(book, monkeypatch):
    sent = claude(monkeypatch, {1: "Siehe 1.250 Läufe.", 3: "Dritter Absatz."}, {})
    run(book)
    page = sent[0][0]["text"]
    assert f"<english>{ENGLISH[0]}</english>\n<translation>Die Grenze ist" in page
    assert f"<english>{ENGLISH[1]}</english>\n</paragraph>" in page
    assert sent[1][0] == sent[0][0]  # the same to the letter, so that it comes from the cache
    assert '<translation number="1">Siehe 1.250 Läufe.</translation>' in sent[1][1]["text"]


def test_a_changed_number_goes_back_once_and_then_stays_in_english(book, monkeypatch):
    wrong = {1: "Siehe 1.520 Läufe.", 3: "Dritter Absatz."}
    sent = claude(monkeypatch, wrong, {1: "Siehe 1.205 Läufe."}, {})
    row, notes = run(book)
    assert "1: the digits differ" in sent[1]
    assert ENGLISH[1] not in translate.translated("de", PAGE)
    assert len(notes) == 1 and ENGLISH[1] in notes[0]


def test_the_second_reader_replaces_a_text_only_when_its_own_passes_the_checks(book, monkeypatch):
    first = {1: "Siehe 1.250 Rennen.", 3: "Dritter Paragraf."}
    claude(monkeypatch, first, {1: "Siehe 1.250 Läufe.", 3: "Absatz 3."})
    run(book)
    found = translate.translated("de", PAGE)
    assert (found[ENGLISH[1]], found[ENGLISH[3]]) == ("Siehe 1.250 Läufe.", "Dritter Paragraf.")


def test_a_page_that_is_new_to_a_language_is_written_whole_or_not_at_all(book, monkeypatch):
    texts = {0: "La limite est :math:`3\\sigma`, soit 2,5 %.", 1: "Voir 1 250 essais."}
    claude(monkeypatch, texts, {}, {})
    run(book, "fr")
    assert not translate.catalogue("fr", PAGE).exists()
    claude(monkeypatch, texts | {3: "Troisième paragraphe."}, {})
    run(book, "fr")
    assert translate.translated("fr", PAGE)[ENGLISH[1]] == "Voir 1\u00a0250 essais."


def test_a_text_that_left_the_page_leaves_its_catalogue(book):
    translate.write("de", PAGE, ENGLISH[1:], {})
    assert ENGLISH[0] not in translate.translated("de", PAGE)


def test_one_run_takes_whole_pages_up_to_its_limit():
    gaps = [translate.Gap(page, 0, "x" * 40) for page in "aabbc"]
    assert [gap.page for gap in translate.within(gaps, 100)] == ["a", "a"]
    assert [gap.page for gap in translate.within(gaps, 10)] == ["a", "a"]
    assert len(translate.within(gaps, 1000)) == 5


def test_a_request_holds_gaps_of_one_page_only():
    gaps = [translate.Gap(page, n, "x" * 3_000) for n, page in enumerate("aaaab")]
    assert [[gap.number for gap in group] for group in translate.groups_of(gaps)] == [
        [0, 1],
        [2, 3],
        [4],
    ]


def test_the_newest_opus_translates_and_the_one_before_it_stands_in():
    listed = [
        SimpleNamespace(id=f"claude-{name}") for name in ("x-9", "opus-9", "opus-8", "opus-7")
    ]
    client = SimpleNamespace(models=SimpleNamespace(list=lambda limit: listed))
    assert translate.newest_opus(client) == ["claude-opus-9", "claude-opus-8"]


def test_the_status_names_each_page_and_its_languages(book):
    found = translate.status(book, ["de", "fr"])
    assert f"| {PAGE} | 3 | 2: de, fr |" in found
