// Pāḷi Terms: helpers shared by all pages

const DATA_URL = "data/terms.json";

// Load data/terms.json once.
async function loadData() {
    const response = await fetch(DATA_URL);
    if (!response.ok) {
        throw new Error("Could not load " + DATA_URL + " (" + response.status + ")");
    }
    return response.json();
}

// ASCII typing notation (aa ii uu "n ~n .t .d .n .l .m) → diacritics.
function asciiToPali(text) {
    return text
        .replace(/aa/g, "ā").replace(/ii/g, "ī").replace(/uu/g, "ū")
        .replace(/AA/g, "Ā").replace(/II/g, "Ī").replace(/UU/g, "Ū")
        .replace(/"n/g, "ṅ").replace(/~n/g, "ñ")
        .replace(/\.t/g, "ṭ").replace(/\.d/g, "ḍ").replace(/\.n/g, "ṇ")
        .replace(/\.l/g, "ḷ").replace(/\.m/g, "ṃ");
}

// Simplify text for searching: lower case, no diacritics, so that
// "panna", "pa~n~naa" and "paññā" all match each other.
function normalize(text) {
    return asciiToPali(String(text))
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

// Alphabetical order that ignores diacritics and case.
function compareTerms(a, b) {
    return normalize(a.term).localeCompare(normalize(b.term));
}

// Find a term entry by its display name (as written in "related").
function findTermByName(terms, name) {
    const key = normalize(name);
    return terms.find(t =>
        normalize(t.term) === key ||
        t.term.split("/").some(part => normalize(part) === key) ||
        t.id === key
    );
}

function lookupLabel(list, id) {
    const item = list.find(x => x.id === id);
    return item ? item.label : id;
}

// Small helper to build elements without innerHTML.
function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs || {})) {
        if (value === undefined || value === null || value === false) continue;
        if (key === "class") node.className = value;
        else node.setAttribute(key, value);
    }
    for (const child of children.flat(Infinity)) {
        if (child === undefined || child === null) continue;
        node.append(child instanceof Node ? child : String(child));
    }
    return node;
}

function termUrl(id) {
    return "term.html?id=" + encodeURIComponent(id);
}

// ---------- Videos ----------

// Load data/videos.json once.
async function loadVideos() {
    const response = await fetch("data/videos.json");
    if (!response.ok) throw new Error("(" + response.status + ")");
    return response.json();
}

// "1:02:03" or "2:03" → seconds
function toSeconds(time) {
    return String(time).split(":").reduce((total, part) => total * 60 + Number(part), 0);
}

// The address of a video, at a moment or with only the parts about one term.
function videoUrl(video, options) {
    const params = new URLSearchParams({ id: video.id, ...options });
    return "video.html?" + params;
}

// The card of a video. With an entry of its "terms" list, it opens the video
// at that moment ("at") or with only the parts about that term ("parts").
function videoCard(video, moment) {
    const { id, at, about, parts } = moment || {};
    const text = about || video.summary;
    const detail = parts ? parts.length + (parts.length === 1 ? " part" : " parts") : at ? "from " + at : video.duration;
    return el("a", {
        class: "video-card",
        href: videoUrl(video, parts ? { term: id } : at ? { t: toSeconds(at) } : {})
    },
        el("img", { src: "https://i.ytimg.com/vi/" + video.id + "/hqdefault.jpg", alt: "", loading: "lazy" }),
        el("span", { class: "video-card-text" },
            el("strong", {}, video.title),
            el("small", {}, [video.teacher, detail].filter(Boolean).join(" · ")),
            text ? el("span", {}, text) : null)
    );
}
