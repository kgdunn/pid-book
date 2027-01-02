# Translation brief

`tools/translate.py` sends this brief, with the term list (`locale/terms.csv`), along with every
paragraph it asks Claude to translate or to check. A person who translates follows it as well.

The book is *Process Improvement using Data* by Kevin Dunn. Its readers are students, engineers and
scientists with little training in statistics, and often little English. Write what a native technical
reader would write: translate the meaning in natural, plain language, and do not follow the English word
order. Be complete: every sentence, nothing added, nothing left out. Keep a plain, neutral voice.

## Rules for every language

- In an equation, translate the words that are read as text, such as `\text{Upper specification limit}` or
  `\text{where}`, and change nothing else. Subscripts, symbols, units and abbreviations stay (`x_\text{new}`,
  `\text{USL}`, `\text{Var}`). Keep the words short: a long equation runs off a phone. An
  ordinal such as `` the :math:`i^\text{th}` row `` loses its "th", and the language's own form follows the
  equation where the sentence needs it: `` de :math:`i`-de rij ``, `` la fila :math:`i` ``.
- Keep all other markup: `|substitutions|`, ``` ``literals`` ```, URLs, `*emphasis*`,
  `**strong**`. Effect names (**A**, **AB**, **C = AB**) stay as they are.
- `` :ref:`text <label>` ``: translate only the text. A bare `` :ref:`label` `` stays as it is. The same for
  `:doc:` and `:factorial:`.
- `` :index:`word` `` becomes `` :index:`translated <word>` ``: the English word stays as the target. If it
  already has a target, translate only the text before `<`.
- An image description has no markup: no asterisks, no backquotes.
- Keep digits as digits and words as words: "3" stays 3, and "three" stays a word. Never add digits that the
  English does not have. In Chinese, Japanese and Korean, a number that the English spells out may be a digit
  where a technical text would use one.
- Code, variable names, software names, and the names of journals, books and papers stay in English. In a
  reference, translate only the remarks around it.
- Text quoted from a figure or from a program's output stays in English, as the reader sees it there, with
  the translation in brackets where it helps.
- No dash as punctuation: use a comma, a colon, brackets or two sentences. Translate the sense of an idiom.
- Use the term list, with the inflection that the sentence needs. Words in brackets or asterisks there are the
  English words, given at the first use on a page. An abbreviation that does not fit the translated words
  (SPE, PCA) is explained in brackets there; a second reader leaves such an explanation in.
- The "range" of a factor and the "region" of the factors are different things: keep them apart.
- Where the English gives no gender for a person, use a neutral form.

## Per language

- **es**: neutral, for all countries; "usted", often simply omitted. Decimal point (1.5). "63 %" and
  "10 000". "500 dólares". ¿ and ¡. Straight `"` quotes.
- **fr**: "vous". Decimal comma (1,5). "63 %", "10 000", and a space before `; : ! ?`. "500 dollars".
  Straight `"` quotes.
- **de**: "Sie". Decimal comma (1,5), 10.000, "63 %". "500 US-Dollar". Straight `"` quotes. Hyphenate
  compounds with English parts.
- **pt_BR**: Brazilian usage, "você". Decimal comma (1,5), 10.000, "63%". "US$ 500". Straight `"` quotes.
- **it**: impersonal forms and infinitives for instructions ("Calcolare ..."). Decimal comma (1,5), 10.000,
  "63%". "500 dollari". Straight `"` quotes.
- **nl**: "u". Decimal comma (1,5), 10.000, "63%". "500 dollar". Straight `"` quotes. Compounds in one word or
  with a hyphen, never with a space.
- **zh_CN**: mainland terms, "您". Full-width punctuation and quotes “ ”; digits, units and Latin text
  half-width, with one space beside Chinese. "63%", "10,000". Emphasis in bold, not italics.
- **ja**: です・ます style. Full-width 、。（） and 「」; half-width digits and Latin text, with one space
  beside Japanese. "63%", "10,000 ドル". Long vowels at the end of loanwords with ー. Emphasis in bold.
- **ko**: formal polite style (-습니다, -십시오). Half-width punctuation, straight `"` quotes, particles directly
  after the markup. "63%", "10,000달러". Emphasis in bold.
