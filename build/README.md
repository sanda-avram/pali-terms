# Build System Overview

This directory contains the scripts that **generate the static website**
from the Pāli term Markdown files.

No server is required. The output is a fully static site.

---

## What the build does

The build process:

1. Reads all Markdown files from [/Paali/](../Paali/)
2. Extracts metadata from the HTML comment block (`<!-- ... -->`)
3. Normalizes metadata using [/config/metadata.json](../config/metadata.json)
4. Converts ASCII Pāli notation into proper diacritics
5. Renders Markdown content into HTML
6. Generates in [/site/](../site/):
   - One HTML page per Pāli term (e.g. [terms/pa~n~na.html](../site/terms/pa~n~na.html))
   <!-- - An [/site/index.html](../site/index.html) listing all terms -->
   - A [termsData.js](../site/termsData.js) file used for sorting/grouping in the browser

---

## Input directories

- [/Paali/](../Paali/)  
  One Markdown file per Pāli term.

- [/config/metadata.json](../config/metadata.json)
  Defines:
  - defaults
  - allowed values
  - normalization rules

---

## Output directory

- [/site/](../site/)
  - [index.html](../site/index.html) – main entry point
  - [terms/](../site/terms/) – individual term pages
  - [termsData.js](../site/termsData.js) – metadata for client-side sorting

The [/site/](../site/) directory can be published directly (e.g. GitHub Pages).

---

## How to run the build

From the project root:

```bash
node build/build.js
```

### Dependencies

The build script uses the following Node.js modules:

- `marked` – for converting Markdown content to HTML

Install it once with:

```bash
npm install marked
