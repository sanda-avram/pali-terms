// Pāḷi Terms: one term (term.html?id=...)
// Metadata comes from data/terms.json; the text comes from the term's
// Markdown file, which is converted to HTML here with marked.js.

async function fetchMarkdown(file) {
    if (!file) return "";
    const response = await fetch(file);
    if (!response.ok) return "";
    return response.text();
}

function section(title, ...content) {
    return el("section", { class: "term-section" }, el("h2", {}, title), ...content);
}

function relatedSection(term, terms) {
    const names = (term.related || []).filter(name => name && name.trim());
    if (!names.length) return null;

    const chips = names.map(name => {
        const target = findTermByName(terms, name);
        return target
            ? el("a", { class: "chip", href: termUrl(target.id), lang: "pi" }, name)
            : el("span", { class: "chip", lang: "pi", title: "Not in the glossary yet" }, name);
    });
    return section("Related terms", el("div", { class: "related-list" }, chips));
}

// Links to the parts of a talk that are about this term.
function partLinks(video, entry) {
    if (!entry.parts) return null;
    return el("ul", { class: "part-links" }, entry.parts.map(part =>
        el("li", {}, el("a", { class: "chip", href: videoUrl(video, { term: entry.id, t: toSeconds(part.from) }) },
            part.from + " " + part.title))));
}

// Talks that explain this term: the videos in data/videos.json that name it
// in their "terms" list.
async function videoSection(term) {
    let data;
    try {
        data = await loadVideos();
    } catch (error) {
        return null;    // the term page is still useful without the videos
    }
    const cards = data.videos.flatMap(video =>
        (video.terms || []).filter(t => t.id === term.id).map(t => el("div", {}, videoCard(video, t), partLinks(video, t))));
    return cards.length ? section("Explained in videos", el("div", { class: "term-videos" }, cards)) : null;
}

function pager(term, terms) {
    const sorted = [...terms].sort(compareTerms);
    const index = sorted.findIndex(t => t.id === term.id);
    const prev = sorted[index - 1];
    const next = sorted[index + 1];

    return el("nav", { class: "pager", "aria-label": "Previous and next term" },
        prev ? el("a", { class: "prev", href: termUrl(prev.id), lang: "pi" },
            el("small", { lang: "en" }, "← Previous"), prev.term) : null,
        next ? el("a", { class: "next", href: termUrl(next.id), lang: "pi" },
            el("small", { lang: "en" }, "Next →"), next.term) : null
    );
}

async function render() {
    const article = document.getElementById("term");
    const id = new URLSearchParams(location.search).get("id") || "";

    let data;
    try {
        data = await loadData();
    } catch (error) {
        article.replaceChildren(el("p", { class: "empty" }, "Could not load the list of terms. " + error.message));
        return;
    }

    const term = data.terms.find(t => t.id === id) || findTermByName(data.terms, id);
    if (!term) {
        article.replaceChildren(
            el("p", { class: "empty" }, "This term is not in the glossary. ",
                el("a", { href: "index.html?q=" + encodeURIComponent(id) }, "Search for it"))
        );
        return;
    }

    document.title = term.term + " · Pāḷi Terms";

    const head = el("header", { class: "term-head" },
        el("h1", { lang: "pi" }, term.term),
        term.gloss ? el("p", { class: "gloss" }, term.gloss) : null,
        el("div", { class: "badges" },
            el("a", { class: "badge stage", href: "index.html?stage=" + term.stage },
                lookupLabel(data.stages, term.stage)),
            (term.themes || []).map(th =>
                el("a", { class: "badge", href: "index.html?theme=" + th }, lookupLabel(data.themes, th)))
        )
    );

    const content = el("div", { class: "term-content" });
    const markdown = (await fetchMarkdown(term.file)).trim();
    if (markdown) {
        // The Markdown files are part of this project and reviewed before inclusion.
        content.innerHTML = marked.parse(markdown);
        content.querySelectorAll("a[href^='http']").forEach(a => {
            a.target = "_blank";
            a.rel = "noopener";
        });
    }

    const keywords = (term.keywords || []).filter(k => k && k.trim());

    const videos = await videoSection(term);

    article.replaceChildren(...[
        head,
        markdown ? el("div", { class: "term-section" }, content) : null,
        videos,
        keywords.length ? section("English keywords", el("p", { class: "keyword-list" }, keywords.join(" · "))) : null,
        relatedSection(term, data.terms),
        pager(term, data.terms)
    ].filter(Boolean));
}

render();
