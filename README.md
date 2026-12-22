# Pāḷi Terms

**Website: [sanda-avram.github.io/pali-terms](https://sanda-avram.github.io/pali-terms/)**

A community-maintained list of Pāḷi terms drawn from the Tipiṭaka, intended to support study and practice within the Theravāda Buddhist tradition.

The project was inspired by Pāḷi study undertaken with **Yuttadhammo Bhikkhu**, with an emphasis on staying close to the original Pāḷi texts and their practical meaning in meditation and daily life. The goal is simplicity, clarity, and fidelity to the sources.

## Scope

- Pāḷi terms as they appear in the **Tipiṭaka**
- English keywords for search and orientation
- Short, practice-oriented descriptions
- No attempt to provide exhaustive dictionary definitions; for those, see the [Digital Pāḷi Reader](https://www.digitalpalireader.online/)

## Structure

The site is plain HTML, CSS and JavaScript. There is no build step: edit a file, reload the page.

```
index.html          list of terms: search, filter by stage and theme, group A–Z / theme / stage
term.html           one term (term.html?id=panna)
videos.html         list of talks with transcripts
video.html          one talk (video.html?id=ih0moT0bvgM): video, transcript, explained words
about.html          stages, themes, how to type diacritics
css/style.css
js/common.js        shared helpers (loading data, diacritic-insensitive matching)
js/search.js        the list page
js/term.js          the term page; converts the term's Markdown to HTML with marked.js
js/videos.js        the list of talks
js/video.js         one talk: player, transcript, word meanings
js/vendor/          marked.js (MIT licence)
data/terms.json     metadata for every term
data/videos.json    metadata for every talk: chapters, corrections, explained words
transcripts/        transcripts copied from YouTube, for talks the podcast site does not have
terms/*.md          the text for each term
```

Each term has:

- one entry in [data/terms.json](data/terms.json) with its name, short gloss, stage, themes, English keywords and related terms;
- one [Markdown](https://www.markdownguide.org/cheat-sheet/) file in [terms/](terms/) with the longer text (Lexical, Contextual, Practice, word parts, references). The file may be empty.

The site loads files with `fetch`, so open it through a web server (for example `python3 -m http.server`), not by double-clicking `index.html`.

## Community and review

Anyone is welcome to contribute terms or improvements. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Intention

This project is offered as a small act of service (dāna) to the community of practitioners and students of the Buddha's teaching.

May it be of benefit.
