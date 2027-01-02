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
    scripts = tmp_path / "_static" / "js" / "interactive"
    scripts.mkdir(parents=True)
    (scripts / "chart.js").write_text('x = t("Signal after {0} runs.", n) + t("Play");', "utf-8")
    (scripts / "play.js").write_text('t("Play"); start("no text of a tool");', "utf-8")
    header = ",".join(["Where", "English", *translate.COLUMNS.values()])
    (tmp_path / "locale").mkdir()
    (tmp_path / translate.TOOLS).write_text(f"{header}\nold,Gone,x,x,x,x,x,x,x,x,x\n", "utf-8")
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
        self.slips = []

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
    _, notes, _ = run(book)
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
    assert translate.newest(client, "opus") == ["claude-opus-9", "claude-opus-8"]


def test_the_status_names_each_page_and_its_languages(book):
    found = translate.status(book, ["de", "fr"])
    assert f"| {PAGE} | 3 | 2: de, fr |" in found


def reading(name: str, *corrections: dict, slips: tuple = ()) -> SimpleNamespace:
    """One result of a batch, with the corrections of the second reader."""
    text = translate.Corrections(paragraphs=corrections, english=slips).model_dump_json()
    usage = {"input_tokens": 9, "cache_creation_input_tokens": 0, "cache_read_input_tokens": 0}
    reply = SimpleNamespace(
        content=[SimpleNamespace(type="text", text=text)],
        usage=SimpleNamespace(**usage, output_tokens=5),
    )
    return SimpleNamespace(custom_id=name, result=SimpleNamespace(type="succeeded", message=reply))


def service(*results) -> tuple[SimpleNamespace, list]:
    """A made-up batch service that answers at once, and the requests that it got."""
    sent = []

    def create(requests):
        sent.extend(requests)
        return SimpleNamespace(id="msgbatch_1")

    batches = SimpleNamespace(
        create=create,
        retrieve=lambda name: SimpleNamespace(processing_status="ended"),
        results=lambda name: results,
    )
    return SimpleNamespace(messages=SimpleNamespace(batches=batches)), sent


def test_a_review_writes_the_corrections_that_pass_the_checks(book, tmp_path, monkeypatch):
    claude(monkeypatch)
    monkeypatch.setattr(translate.Translator, "system", [], raising=False)
    translate.write(
        "de", PAGE, ENGLISH, {ENGLISH[1]: "Siehe 1.250 Rennen.", ENGLISH[3]: "Dritter."}
    )
    client, sent = service(
        reading(
            "de-0",
            {"number": 1, "text": "Siehe 1.250 Läufe.", "why": "run of an experiment"},
            {"number": 3, "text": "Absatz 3.", "why": "a digit that the English does not have"},
        )
    )
    report = translate.review(client, "claude-opus-9", book, ["de"], None)
    found = translate.translated("de", PAGE)
    assert (found[ENGLISH[1]], found[ENGLISH[3]]) == ("Siehe 1.250 Läufe.", "Dritter.")
    assert "| German | 3 | 1 | 1 | 0 | 9 and 0 cached | 5 |" in report
    details = (tmp_path / "_build" / "corrections.md").read_text(encoding="utf-8")
    assert "run of an experiment" in details and "NOT USED, the digits differ" in details
    assert (
        "Check these paragraphs of it: 0, 1, 3."
        in sent[0]["params"]["messages"][0]["content"][1]["text"]
    )


def test_a_batch_of_an_earlier_run_is_collected_and_not_sent_again(book, monkeypatch):
    claude(monkeypatch)
    monkeypatch.setattr(translate.Translator, "system", [], raising=False)
    client, sent = service(reading("de-0"))
    translate.review(client, "claude-opus-9", book, ["de"], "msgbatch_1")
    assert not sent


def test_a_slip_in_the_english_is_listed_once_with_the_number_of_readers(
    book, tmp_path, monkeypatch
):
    claude(monkeypatch)
    monkeypatch.setattr(translate.Translator, "system", [], raising=False)
    slip = {"number": 3, "words": "Third paragraph", "wrong": "No verb.", "suggestion": "Add one."}
    other = {"number": 1, "words": "runs", "wrong": "Plural.", "suggestion": "run"}
    for language in ("de", "nl"):
        translate.write(language, PAGE, ENGLISH, {ENGLISH[1]: "1.250", ENGLISH[3]: "x"})
    client, _ = service(reading("de-0", slips=(other, slip)), reading("nl-1", slips=(slip,)))
    translate.review(client, "claude-fable-9", book, ["de", "nl"], None)
    found = (tmp_path / "_build" / "english.md").read_text(encoding="utf-8")
    assert found.index("named 2 times") < found.index("Plural.")
    assert found.count("No verb.") == 1
    translate.write_slips([], book)
    assert not (tmp_path / "_build" / "english.md").exists()


def test_the_texts_of_the_tools_are_collected_from_their_scripts(book):
    rows = translate.table(translate.TOOLS)
    assert [(row["English"], row["Where"]) for row in rows] == [
        ("Signal after {0} runs.", "chart"),
        ("Play", "chart play"),
    ]


def test_a_text_of_a_tool_is_translated_in_its_column(book, monkeypatch):
    texts = [row["English"] for row in translate.table(translate.TOOLS)]
    wrong, right = "Signal nach Läufen.", "Signal nach {0} Läufen."
    sent = claude(monkeypatch, {0: wrong, 1: "Abspielen"}, {0: right}, {})
    translate.translate_language(None, [], {translate.TOOLS: texts}, "de", 60_000)
    assert 'number="0" of="chart"' in sent[0][0]["text"]
    assert "places for values" in sent[1]
    assert translate.translated("de", translate.TOOLS) == dict(
        zip(texts, (right, "Abspielen"), strict=True)
    )
    assert translate.translated("nl", translate.TOOLS) == {}
    gap = translate.Gap(translate.TOOLS, 1, "Play")
    assert "double quote" in translate.problems(gap, 'Das "Spiel"', "de")[0]


def test_only_the_paragraphs_around_a_missing_one_go_along():
    messages = [f"Paragraph {n}." for n in range(60)]
    found = translate.as_context(PAGE, messages, {}, [30])
    assert "Paragraph 22." in found and "Paragraph 38." in found
    assert "Paragraph 21." not in found and "Paragraph 39." not in found
    assert "Paragraph 59." in translate.as_context(PAGE, messages, {})
