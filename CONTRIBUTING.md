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

## Adding a video

Most talks by Yuttadhammo Bhikkhu are also on the [Sirimangalo podcast site](https://podcast.sirimangalo.org/), with an automatic transcript. The site loads that transcript by the YouTube video id (the part after `watch?v=`), so nothing has to be copied. Add an entry to the `videos` list in [data/videos.json](data/videos.json); only `id` and `title` are required:

```json
{
    "id": "ih0moT0bvgM",
    "title": "Buddhist Explanation of Karma",
    "teacher": "Yuttadhammo Bhikkhu",
    "date": "2013-02-02",
    "duration": "49:12",
    "summary": "One or two sentences.",
    "terms": [{ "id": "kamma" }, { "id": "cetana", "at": "4:11", "about": "Why intention is what counts." }],
    "chapters": [{ "at": "1:15", "title": "Where the word karma comes from" }],
    "corrections": [["ahosikam", "ahosi-kamma"]],
    "words": [{ "at": "25:10", "pali": "garuka-kamma", "english": "weighty kamma", "note": "Short explanation." }]
}
```

| Field | Meaning |
|---|---|
| `terms` | The glossary terms this talk explains. The video then appears on the page of each term. With `at`, it opens at that moment; `about` says what is explained there |
| `chapters` | Headings, in order of time |
| `corrections` | Words the automatic transcript got wrong: first as written there, then the right form |
| `words` | Explanations shown in a box at that moment of the talk, in order of time |
| `transcript` | Only if the podcast site has no transcript: your own file, for example `transcripts/ID.txt` or `transcripts/ID.srt` |
| `transcriptNote` | A sentence shown above your own transcript, for example that it was edited |

### Only some parts of a talk

If only some parts of a talk are about a term, list them as `parts` instead of `at`. The term page then links to those parts, and the video page shows the transcript of those parts only:

```json
{
    "id": "citta",
    "about": "What this talk says about citta.",
    "parts": [
        { "from": "3:26", "to": "3:58", "title": "Pronunciation" },
        { "from": "27:21", "to": "29:16", "title": "Explanation", "about": "A short summary, if you like." }
    ]
}
```

### A transcript from YouTube

If a talk is not on the podcast site, open it on YouTube, click **...more** under the video and then **Show transcript**. Select the lines you need, with their times, copy them, and paste them into `transcripts/ID.txt`. You can paste the whole transcript: the page picks the right parts by their times.

### Words

Words that are in the glossary are underlined in the transcript automatically. The `spoken` list at the top of the file says which English or Sanskrit forms belong to which term, for example `karma` to `kamma`.

## Typing diacritics

If you cannot type diacritics, write `aa ii uu "n ~n .t .d .n .l .m` and they will be converted during review. Search on the site accepts both forms.

## Adding a stage or theme

Stages and themes are listed at the top of `data/terms.json`. Add a new theme there (with an `id` and a `label`) before using it in a term.

## Submitting

**With GitHub:** fork the repository, make your changes, and open a pull request. Keep each pull request to one term or one kind of change.

**Without GitHub:** [open an issue](https://github.com/sanda-avram/pali-terms/issues) and paste the term and its text there.
