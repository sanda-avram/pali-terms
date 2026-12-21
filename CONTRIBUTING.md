# Contributing

Thank you for your interest in contributing. No advanced technical knowledge is required. If you are unsure about any part of this, submit a draft; it can be refined during review.

## Adding a new term

1. Choose an **id**: the term in plain lowercase ASCII, without diacritics (paññā → `panna`, satipaṭṭhāna → `satipatthana`).
2. Add an entry to the `terms` list in [data/terms.json](data/terms.json):

```json
{
    "id": "panna",
    "term": "paññā",
    "gloss": "wisdom; understanding; discernment",
    "stage": "foundational",
    "themes": ["wisdom", "meditation"],
    "keywords": ["wisdom", "understanding", "insight"],
    "related": ["ñāṇa", "vipassanā"],
    "file": "terms/panna.md"
}
```

| Field | Meaning |
|---|---|
| `id` | ASCII name, also the Markdown file name and the address `term.html?id=...` |
| `term` | The Pāḷi word with diacritics, as it should be shown |
| `gloss` | A short English meaning, shown in the list and at the top of the term page |
| `stage` | `foundational`, `intermediate` or `specialized` (see `stages` at the top of the file) |
| `themes` | One or more theme ids from `themes` at the top of the file |
| `keywords` | English words a reader might search for |
| `related` | Other Pāḷi terms, written with diacritics; they become links when the term exists in the glossary |
| `file` | The Markdown file with the longer text |

3. Create `terms/<id>.md` with the longer text. Use any of these sections and leave out the ones you have nothing for:

```md
## Word parts
**vi** + **passanā**

## Lexical
Dictionary-style meaning.

## Contextual
How the word is used in the texts.

## Practice
What it means in practice.

## References

### Video
- **Title**
  - Teacher:
  - Link:
  - Timestamps:
```

To link to another term inside the text, write `[sati](term.html?id=sati)`.

## Typing diacritics

If you cannot type diacritics, write `aa ii uu "n ~n .t .d .n .l .m` and they will be converted during review. Search on the site accepts both forms.

## Adding a stage or theme

Stages and themes are listed at the top of `data/terms.json`. Add a new theme there (with an `id` and a `label`) before using it in a term.

## Submitting

**With GitHub:** fork the repository, make your changes, and open a pull request. Keep each pull request to one term or one kind of change.

**Without GitHub:** [open an issue](https://github.com/sanda-avram/pali-terms/issues) and paste the term and its text there.
