const fs = require("fs");
const path = require("path");
const { marked } = require('marked');

const paaliDir = path.join(__dirname, "..", "Paali");
const siteDir = path.join(__dirname, "..", "site");
const termsDir = path.join(siteDir, "terms");
const configPath = path.join(__dirname, "..", "config", "metadata.json");

if (!fs.existsSync(siteDir)) fs.mkdirSync(siteDir);
if (!fs.existsSync(termsDir)) fs.mkdirSync(termsDir);

const config = JSON.parse(fs.readFileSync(configPath, "utf8"));

const diacriticMap = [
    [/aa/g, 'ā'], [/AA/g, 'Ā'],
    [/ii/g, 'ī'], [/II/g, 'Ī'],
    [/uu/g, 'ū'], [/UU/g, 'Ū'],
    [/"n/g, 'ṅ'], [/"N/g, 'Ṅ'],
    [/~n/g, 'ñ'], [/~N/g, 'Ñ'],
    [/\.t/g, 'ṭ'], [/\.T/g, 'Ṭ'],
    [/\.d/g, 'ḍ'], [/\.D/g, 'Ḍ'],
    [/\.n/g, 'ṇ'], [/\.N/g, 'Ṇ'],
    [/\.l/g, 'ḷ'], [/\.L/g, 'Ḷ'],
    [/\.m/g, 'ṃ'], [/\.M/g, 'Ṃ'],
];

function toDiacritics(ascii) {
    let term = ascii;
    diacriticMap.forEach(([regex, replacement]) => {
        term = term.replace(regex, replacement);
    });
    return term;
}

function parseMetadata(text) {
  const metadata = {};
  if (!text) return metadata;

  const lines = text.split("\n");
  lines.forEach(line => {
    const trimmed = line.trim();
    if (!trimmed) return;

    const [key, ...rest] = trimmed.split(":");
    if (!key || rest.length === 0) return;

    const valueText = rest.join(":").trim();

    if (valueText.startsWith("[") && valueText.endsWith("]")) {
      try {
        metadata[key.trim()] = JSON.parse(valueText);
      } catch (e) {
        console.warn("Could not parse array for key:", key);
        metadata[key.trim()] = [];
      }
    } else {
      metadata[key.trim()] = valueText;
    }
  });

  return metadata;
}

// Normalize using config
function normalizeMetadata(meta) {
  const normalized = {};

  for (const key in config) {
    const conf = config[key];
    let value = meta[key];

    if (value === undefined || value === "") {
      value = conf.default;
    } else if (conf.map && conf.map[value] !== undefined) {
      value = conf.map[value];
    } else if (conf.allowNew) {
      // keep as is
    } else if (conf.default !== undefined) {
      value = conf.default;
    }

    normalized[key] = value;
  }

  // Keep keywords as-is
  if (meta.keywords) normalized.keywords = meta.keywords;

  return normalized;
}

const files = fs.readdirSync(paaliDir);

const terms = [];

function sanitizeFilename(asciiName) {
    return asciiName
        .replace(/[^a-zA-Z0-9_.~-]/g, "")  // remove quotes, spaces, special chars
        .replace(/$/i, ".html");       // convert .md → .html
        // .replace(/[^a-zA-Z0-9_.~-]/g, "")  // remove quotes, spaces, special chars
        // .replace(/\.md$/i, ".html");       // convert .md → .html
}


files.forEach(file => {
  const filePath = path.join(paaliDir, file);
  const content = fs.readFileSync(filePath, "utf8");
  const match = content.match(/<!--([\s\S]*?)-->/);

  let metadataText = "";
  let bodyText = content;

  if (match) {
    metadataText = match[1].trim();
    bodyText = content.slice(match.index + match[0].length).trim();
  }

  const parsedMeta = parseMetadata(metadataText);
  const normalizedMeta = normalizeMetadata(parsedMeta);

  const asciiTerm = file.replace(/\.md$/, "");
  const diacriticTerm = toDiacritics(asciiTerm);
  const bodyHTML = marked(bodyText);


  // Save term HTML page
  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${diacriticTerm}</title>
<style>
body { font-family: system-ui, sans-serif; max-width: 700px; margin: 2rem auto; line-height: 1.6; }
iframe { width: 100%; height: 200px; border: 1px solid #ccc; }
</style>
</head>
<body>
<h1>${diacriticTerm}</h1>

<iframe
src="https://www.digitalpalireader.online/_dprhtml/index.html?feature=dictionary&type=MULTI&query=${diacriticTerm}"
title="Digital Pali Reader"
sandbox="allow-same-origin allow-scripts allow-popups allow-forms">
</iframe>

<p>${bodyHTML}</p>

<p><strong>Category:</strong> ${normalizedMeta.category} | <strong>Class:</strong> ${normalizedMeta.class} | <strong>Level:</strong> ${normalizedMeta.level}</p>
</body>
</html>
`;

  const htmlFileName = sanitizeFilename(asciiTerm);
  fs.writeFileSync(path.join(termsDir, htmlFileName), htmlContent);
  terms.push({ ascii: asciiTerm, htmlFile: htmlFileName, term: diacriticTerm, ...normalizedMeta });
});

// Generate index.html
// let indexHTML = `
// <!DOCTYPE html>
// <html lang="en">
// <head>
// <meta charset="UTF-8">
// <title>Pali Terms</title>
// <style>
// body { font-family: system-ui, sans-serif; max-width: 700px; margin: 2rem auto; line-height: 1.6; }
// a { text-decoration: none; color: #006400; }
// select { margin-bottom: 1rem; }
// </style>
// </head>
// <body>
// <h1>Pali Terms</h1>

// <label for="sortSelect">Sort/Group by:</label>
// <select id="sortSelect">
//   <option value="alphabetical">Alphabetical</option>
//   <option value="level">Level</option>
//   <option value="class">Class</option>
//   <option value="category">Category</option>
// </select>

// <ul id="termList"></ul>

// <script src="termsData.js"></script> <!-- generated by build.js -->
// <script>
// const ul = document.getElementById("termList");
// const select = document.getElementById("sortSelect");

// // render terms
// function renderTerms(sortBy) {
//     ul.innerHTML = "";

//     let sortedTerms = [...termsData];

//     if (sortBy === "alphabetical") {
//         sortedTerms.sort((a,b)=> a.term.localeCompare(b.term));
//     } else if (sortBy === "level") {
//         sortedTerms.sort((a,b)=> a.level - b.level || a.term.localeCompare(b.term));
//     } else if (sortBy === "class") {
//         sortedTerms.sort((a,b)=> a.class.localeCompare(b.class) || a.term.localeCompare(b.term));
//     } else if (sortBy === "category") {
//         sortedTerms.sort((a,b)=> a.category.localeCompare(b.category) || a.term.localeCompare(b.term));
//     }

//     sortedTerms.forEach(t => {
//         const li = document.createElement("li");
//         const a = document.createElement("a");
//         a.href = `terms/${t.htmlFile}`;
//         a.textContent = t.term;
//         li.appendChild(a);
//         li.innerHTML += ` (${t.category}, ${t.class}, level ${t.level})`;
//         ul.appendChild(li);
//     });
// }

// // initialize
// renderTerms(select.value);
// select.addEventListener("change", () => renderTerms(select.value));
// </script>
// </body>
// </html>
// <!DOCTYPE html>
// <html lang="en">
// <head>
// <meta charset="UTF-8">
// <title>Pali Terms</title>
// <style>
// body { font-family: system-ui, sans-serif; max-width: 700px; margin: 2rem auto; line-height: 1.6; }
// a { text-decoration: none; color: #006400; }
// </style>
// </head>
// <body>
// <h1>Pali Terms</h1>
// <ul>
// `;

// terms.sort((a,b) => a.term.localeCompare(b.term)).forEach(t => {
//     indexHTML += `<li><a href="terms/${t.htmlFile}">${t.term}</a> (${t.category}, ${t.class}, level ${t.level})</li>\n`;
// });

// indexHTML += `
// </ul>
// </body>
// </html>
// `;

// fs.writeFileSync(path.join(siteDir, "index.html"), indexHTML);

// After generating all individual term pages
const termsDataPath = path.join(siteDir, "termsData.js");
const jsContent = `const termsData = ${JSON.stringify(terms, null, 2)};`;
fs.writeFileSync(termsDataPath, jsContent);


console.log("Site generation complete!");
