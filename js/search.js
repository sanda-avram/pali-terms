// Pāḷi Terms: list page (index.html)
// Search, filter by stage and theme, group by letter, theme or stage.
// The current choices are kept in the URL, so links and the Back button work.

let DATA = null;

const state = {
    q: "",
    stage: "",
    theme: "",
    group: "letter"
};

const GROUPS = [
    { id: "letter", label: "A–Z" },
    { id: "theme", label: "Theme" },
    { id: "stage", label: "Stage" }
];

function readStateFromUrl() {
    const params = new URLSearchParams(location.search);
    state.q = params.get("q") || "";
    state.stage = params.get("stage") || "";
    state.theme = params.get("theme") || "";
    state.group = params.get("group") || "letter";
}

function writeStateToUrl() {
    const params = new URLSearchParams();
    if (state.q) params.set("q", state.q);
    if (state.stage) params.set("stage", state.stage);
    if (state.theme) params.set("theme", state.theme);
    if (state.group !== "letter") params.set("group", state.group);
    const query = params.toString();
    history.replaceState(null, "", query ? "?" + query : location.pathname);
}

// ---------- Matching ----------

function matches(term, query) {
    if (!query) return true;
    const haystack = [term.term, term.id, term.gloss, ...(term.keywords || [])]
        .map(normalize)
        .join(" | ");
    return query.split(/\s+/).every(word => haystack.includes(word));
}

// Rank exact and prefix matches on the Pāḷi word first.
function score(term, query) {
    if (!query) return 0;
    const name = normalize(term.term);
    if (name === query) return 0;
    if (name.startsWith(query)) return 1;
    return 2;
}

function filteredTerms() {
    const query = normalize(state.q);
    return DATA.terms
        .filter(t => !state.stage || t.stage === state.stage)
        .filter(t => !state.theme || (t.themes || []).includes(state.theme))
        .filter(t => matches(t, query))
        .sort((a, b) => score(a, query) - score(b, query) || compareTerms(a, b));
}

// ---------- Grouping ----------

function groupTerms(terms) {
    const groups = new Map();

    const add = (key, label, description, term) => {
        if (!groups.has(key)) groups.set(key, { label, description, terms: [] });
        groups.get(key).terms.push(term);
    };

    if (state.group === "stage") {
        for (const stage of DATA.stages) groups.set(stage.id, { label: stage.label, description: stage.description, terms: [] });
        for (const t of terms) add(t.stage, lookupLabel(DATA.stages, t.stage), "", t);
    } else if (state.group === "theme") {
        for (const theme of DATA.themes) groups.set(theme.id, { label: theme.label, terms: [] });
        for (const t of terms) {
            const themes = t.themes && t.themes.length ? t.themes : ["other"];
            for (const th of themes) add(th, lookupLabel(DATA.themes, th), "", t);
        }
    } else {
        for (const t of terms) {
            const letter = normalize(t.term).charAt(0).toUpperCase();
            add(letter, letter, "", t);
        }
        return [...groups.values()].sort((a, b) => a.label.localeCompare(b.label));
    }

    return [...groups.values()].filter(g => g.terms.length);
}

// ---------- Rendering ----------

function renderChips(container, items, current, onPick, allLabel) {
    container.replaceChildren();
    const all = [{ id: "", label: allLabel }, ...items];
    for (const item of all) {
        const button = el("button", {
            type: "button",
            class: "chip",
            "aria-pressed": String(item.id === current),
            title: item.description || null
        }, item.label);
        button.addEventListener("click", () => onPick(item.id));
        container.append(button);
    }
}

function termCard(term) {
    const badges = el("span", { class: "badges" },
        el("span", { class: "badge stage" }, lookupLabel(DATA.stages, term.stage)),
        (term.themes || []).map(th => el("span", { class: "badge" }, lookupLabel(DATA.themes, th)))
    );
    return el("li", {},
        el("a", { class: "term-card", href: termUrl(term.id), lang: "pi" },
            el("span", { class: "pali" }, term.term),
            el("span", { class: "gloss", lang: "en" }, term.gloss || ""),
            badges
        )
    );
}

function renderList() {
    const terms = filteredTerms();
    const list = document.getElementById("term-list");
    const count = document.getElementById("result-count");

    list.replaceChildren();

    const total = DATA.terms.length;
    count.textContent = terms.length === total
        ? total + " terms"
        : terms.length + " of " + total + " terms";

    if (!terms.length) {
        list.append(el("p", { class: "empty" }, "No terms match. Try another spelling or clear the filters."));
        return;
    }

    // While searching, show one flat list ordered by best match.
    const groups = state.q
        ? [{ label: "", terms }]
        : groupTerms(terms);

    for (const group of groups) {
        if (group.label) {
            list.append(el("h2", { class: "group-title" },
                group.label,
                el("small", {}, group.terms.length)
            ));
        }
        list.append(el("ul", { class: "term-grid" }, group.terms.map(termCard)));
    }
}

function renderControls() {
    renderChips(document.getElementById("stage-filter"), DATA.stages, state.stage, id => {
        state.stage = id;
        update();
    }, "All");

    const themeSelect = document.getElementById("theme-filter");
    themeSelect.replaceChildren(...[{ id: "", label: "All themes" }, ...DATA.themes].map(t =>
        el("option", { value: t.id, selected: t.id === state.theme ? "selected" : null }, t.label)
    ));

    const groupSelect = document.getElementById("group-by");
    groupSelect.replaceChildren(...GROUPS.map(g =>
        el("option", { value: g.id, selected: g.id === state.group ? "selected" : null }, g.label)
    ));
}

function update() {
    writeStateToUrl();
    renderControls();
    renderList();
}

// ---------- Start ----------

async function init() {
    readStateFromUrl();

    const search = document.getElementById("search");
    search.value = state.q;

    try {
        DATA = await loadData();
    } catch (error) {
        document.getElementById("term-list").replaceChildren(
            el("p", { class: "empty" }, "Could not load the list of terms. " + error.message)
        );
        return;
    }

    search.addEventListener("input", () => {
        state.q = search.value;
        writeStateToUrl();
        renderList();
    });

    // Press "/" anywhere to jump to the search box.
    document.addEventListener("keydown", e => {
        if (e.key === "/" && document.activeElement !== search) {
            e.preventDefault();
            search.focus();
        }
    });

    document.getElementById("theme-filter").addEventListener("change", e => {
        state.theme = e.target.value;
        update();
    });

    document.getElementById("group-by").addEventListener("change", e => {
        state.group = e.target.value;
        update();
    });

    update();
}

init();
