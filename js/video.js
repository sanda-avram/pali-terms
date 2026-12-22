// Pāḷi Terms: one video with its transcript (video.html?id=...)
// Details about the video come from data/videos.json, and the meanings of
// the words from data/terms.json. The transcript is a subtitle (.srt) file,
// loaded from the Sirimangalo podcast site, or the "transcript" file named in
// data/videos.json: an .srt file, or a .txt file with the text copied from
// "Show transcript" on YouTube.
// With &term=..., only the parts of the talk about that term are shown.

let player = null;      // YouTube player, once it is ready
let cues = [];          // [{ start, end, text, node }]
let currentCue = null;

// ---------- Small helpers ----------

function toClock(seconds) {
    const s = Math.floor(seconds);
    const two = n => String(n).padStart(2, "0");
    const h = Math.floor(s / 3600);
    const m = Math.floor(s / 60) % 60;
    return (h ? h + ":" + two(m) : m) + ":" + two(s % 60);
}

function parseSrt(text) {
    const stamp = /(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)/;
    const result = [];
    for (const block of text.replace(/\r/g, "").split(/\n\s*\n/)) {
        const lines = block.split("\n");
        const i = lines.findIndex(line => stamp.test(line));
        if (i < 0) continue;
        const t = lines[i].match(stamp).slice(1).map(Number);
        const words = lines.slice(i + 1).join(" ").trim();
        if (!words) continue;
        result.push({
            start: t[0] * 3600 + t[1] * 60 + t[2] + t[3] / 1000,
            end: t[4] * 3600 + t[5] * 60 + t[6] + t[7] / 1000,
            text: words
        });
    }
    return result;
}

// Text copied from "Show transcript" on YouTube: a time, then the words, on
// the same line or on the next ones. Anything before the first time is ignored,
// and so are YouTube's own headings ("Chapter 1: ...").
function parseYouTubeText(text) {
    const spokenTime = "(?:(?:1 (?:hour|minute|second)|\\d+ (?:hours|minutes|seconds))(?:, )?)";
    const timeLine = new RegExp("^((?:\\d+:)?\\d+:\\d\\d)\\s*" + spokenTime + "*\\s*(.*)$");
    const onlySpokenTime = new RegExp("^" + spokenTime + "+$");
    const result = [];
    for (const raw of text.split(/\r?\n/)) {
        const line = raw.trim();
        const match = line.match(timeLine);
        if (match) result.push({ start: toSeconds(match[1]), text: match[2] });
        else if (line && result.length && !onlySpokenTime.test(line) && !/^Chapter \d+:/.test(line)) {
            const last = result[result.length - 1];
            last.text = (last.text + " " + line).trim();
        }
    }
    result.forEach((cue, i) => {
        cue.end = i + 1 < result.length ? result[i + 1].start : cue.start + 8;
    });
    return result.filter(cue => cue.text && !/^\[.*\]$/.test(cue.text));
}

// Join the short subtitle lines into paragraphs. A new paragraph starts
// after a full sentence once the text is long enough, and at every chapter.
function toParagraphs(list, chapterStarts) {
    const paragraphs = [];
    let current = null;
    let length = 0;
    list.forEach((cue, i) => {
        const previous = list[i - 1];
        const newChapter = previous && chapterStarts.some(s => s > previous.start && s <= cue.start);
        const longEnough = previous && (length > 700 || length > 380 && /[.?!]["”']?$/.test(previous.text));
        if (!current || newChapter || longEnough) {
            current = [];
            length = 0;
            paragraphs.push(current);
        }
        current.push(cue);
        length += cue.text.length;
    });
    return paragraphs;
}

// ---------- Pāḷi words in the transcript ----------

function plain(text) {
    return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

// Map every form that may be heard ("karma", "jhanas") to a glossary term.
function buildWordFinder(terms, spoken) {
    const forms = new Map();
    for (const term of terms) {
        const names = term.term.split("/").map(n => n.trim());
        for (const form of [...names, ...((spoken || {})[term.id] || [])]) {
            forms.set(plain(form), term);
        }
    }
    const pattern = [...forms.keys()]
        .sort((a, b) => b.length - a.length)
        .map(f => f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("|");
    return { forms, regex: new RegExp("(?<![\\p{L}-])(" + pattern + ")(?![\\p{L}-])", "gu") };
}

// Text → text and word buttons. Each term is marked once per chapter.
function markWords(text, finder, seen) {
    const composed = text.normalize("NFC");
    const letters = [...composed];
    // Compare letter by letter, so positions stay the same without diacritics.
    const simple = letters.map(c => plain(c)[0] || " ").join("");
    const parts = [];
    let from = 0;
    for (const match of simple.matchAll(finder.regex)) {
        const term = finder.forms.get(match[1]);
        if (seen.has(term.id)) continue;
        seen.add(term.id);
        parts.push(letters.slice(from, match.index).join(""));
        const word = letters.slice(match.index, match.index + match[1].length).join("");
        const button = el("button", { type: "button", class: "word", "aria-haspopup": "dialog" }, word);
        button.addEventListener("click", event => {
            event.stopPropagation();
            showWord(button, term);
        });
        parts.push(button);
        from = match.index + match[1].length;
    }
    parts.push(letters.slice(from).join(""));
    return parts;
}

function closeWord(returnFocus) {
    const card = document.getElementById("word-card");
    if (!card) return;
    if (returnFocus && card.opener) card.opener.focus();
    card.remove();
}

function showWord(button, term) {
    closeWord();
    const card = el("div", { id: "word-card", class: "word-card", role: "dialog", "aria-label": term.term },
        el("strong", { class: "pali", lang: "pi" }, term.term),
        el("p", {}, term.gloss || ""),
        el("a", { href: termUrl(term.id), target: "_blank", rel: "noopener" }, "Open in the glossary")
    );
    card.opener = button;
    document.body.append(card);
    const box = button.getBoundingClientRect();
    const left = Math.min(box.left, document.documentElement.clientWidth - card.offsetWidth - 12);
    const below = box.bottom + card.offsetHeight + 12 < window.innerHeight;
    card.style.left = Math.max(12, left) + window.scrollX + "px";
    card.style.top = (below ? box.bottom + 6 : box.top - card.offsetHeight - 6) + window.scrollY + "px";
    card.querySelector("a").focus({ preventScroll: true });
}

document.addEventListener("click", event => {
    if (!event.target.closest("#word-card")) closeWord();
});
document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeWord(true);
});

// ---------- Player ----------

function seek(seconds) {
    if (!player) return;
    player.seekTo(seconds, true);
    player.playVideo();
}

function timeButton(seconds, label) {
    const button = el("button", { type: "button", class: "time", "aria-label": "Play from " + toClock(seconds) },
        label || toClock(seconds));
    button.addEventListener("click", () => seek(seconds));
    return button;
}

function startPlayer(id, start) {
    window.onYouTubeIframeAPIReady = () => {
        new YT.Player("player", {
            videoId: id,
            host: "https://www.youtube-nocookie.com",
            playerVars: { rel: 0, playsinline: 1, start },
            events: {
                onReady: event => {
                    player = event.target;
                    setInterval(followVideo, 300);
                }
            }
        });
    };
    document.head.append(el("script", { src: "https://www.youtube.com/iframe_api" }));
}

// Mark the sentence being spoken and keep it in view.
function followVideo() {
    if (player.getPlayerState() !== 1) return;
    const now = player.getCurrentTime();
    let cue = null;
    for (const c of cues) {
        if (c.start > now + 0.2) break;
        cue = c;
    }
    if (cue && now > cue.end + 5) cue = null;   // between two parts
    if (!cue || cue === currentCue) return;
    if (currentCue) currentCue.node.classList.remove("now");
    cue.node.classList.add("now");
    currentCue = cue;

    if (!document.getElementById("follow").checked || document.getElementById("word-card")) return;
    const box = cue.node.getBoundingClientRect();
    const stage = document.querySelector(".video-side");
    // On a narrow screen the player covers the top of the page.
    const top = getComputedStyle(stage).position === "sticky" && stage.offsetWidth > window.innerWidth * 0.8
        ? stage.offsetHeight : 0;
    if (box.top < top + 20 || box.bottom > window.innerHeight - 80) {
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollBy({ top: box.top - top - (window.innerHeight - top) / 3, behavior: calm ? "auto" : "smooth" });
    }
}

// ---------- Transcript ----------

function noteCard(word) {
    return el("aside", { class: "note" },
        el("strong", { class: "pali", lang: "pi" }, word.pali),
        " ", el("span", { class: "note-english" }, word.english),
        el("p", {}, word.note)
    );
}

function renderTranscript(video, finder, list) {
    const chapters = (video.chapters || []).map(c => ({ ...c, start: toSeconds(c.at) }));
    const notes = (video.words || []).map(w => ({ ...w, start: toSeconds(w.at) }));
    const paragraphs = toParagraphs(list, chapters.map(c => c.start));
    const nodes = [];
    let seen = new Set();

    paragraphs.forEach((paragraph, i) => {
        const next = paragraphs[i + 1];
        const end = next ? Math.floor(next[0].start) : Infinity;

        while (chapters.length && chapters[0].start <= paragraph[0].start) {
            const chapter = chapters.shift();
            nodes.push(el("h2", { id: "t" + chapter.start }, chapter.title));
            seen = new Set();
        }

        const text = el("p", {});
        for (const cue of paragraph) {
            cue.node = el("span", { class: "cue" }, markWords(cue.text, finder, seen));
            cue.node.addEventListener("click", () => {
                if (!String(window.getSelection())) seek(cue.start);
            });
            text.append(cue.node, " ");
        }
        nodes.push(el("div", { class: "paragraph" }, timeButton(paragraph[0].start), text));

        while (notes.length && notes[0].start < end) nodes.push(noteCard(notes.shift()));
    });
    return nodes;
}

// Only the parts about one term, each with its title and explanation.
function renderParts(video, parts, finder) {
    const all = cues;
    cues = [];
    return parts.flatMap(part => {
        const from = toSeconds(part.from);
        const to = part.to ? toSeconds(part.to) : Infinity;
        const list = all.filter(cue => cue.end > from + 0.5 && cue.start < to);
        const words = (video.words || []).filter(w => toSeconds(w.at) >= from && toSeconds(w.at) < to);
        cues.push(...list);
        return [
            el("h2", { id: "t" + from }, part.title, " ", timeButton(from, part.from + (part.to ? "–" + part.to : ""))),
            part.about ? el("p", { class: "part-about" }, part.about) : null,
            ...renderTranscript({ words }, finder, list)
        ].filter(Boolean);
    });
}

async function loadTranscript(video, base) {
    const response = await fetch(video.transcript || base + video.id + ".srt");
    if (!response.ok) throw new Error("(" + response.status + ")");
    const text = await response.text();
    let list = text.includes("-->") ? parseSrt(text) : parseYouTubeText(text);
    for (const [heard, right] of video.corrections || []) {
        list = list.map(cue => ({ ...cue, text: cue.text.replaceAll(heard, right) }));
    }
    return list;
}

// ---------- Page ----------

async function renderVideo() {
    const page = document.getElementById("video");
    const params = new URLSearchParams(location.search);
    const id = params.get("id") || "";
    let data, glossary;
    try {
        [data, glossary] = await Promise.all([loadVideos(), loadData()]);
    } catch (error) {
        page.replaceChildren(el("p", { class: "empty" }, "Could not load this page. " + error.message));
        return;
    }

    const video = data.videos.find(v => v.id === id);
    if (!video) {
        page.replaceChildren(el("p", { class: "empty" }, "This video is not in the list."));
        return;
    }
    document.title = video.title + " · Pāḷi Terms";

    const entry = (video.terms || []).find(t => t.id === params.get("term") && t.parts);
    const parts = entry ? entry.parts : null;
    const term = entry && glossary.terms.find(t => t.id === entry.id);
    const startAt = Math.floor(Number(params.get("t"))) || (parts ? toSeconds(parts[0].from) : 0);

    const outline = parts ? parts.map(p => ({ at: p.from, title: p.title })) : video.chapters || [];
    const chapters = outline.map(c => {
        const start = toSeconds(c.at);
        const link = el("a", { href: "#t" + start }, el("span", { class: "time" }, c.at), " ", c.title);
        link.addEventListener("click", () => seek(start));
        return el("li", {}, link);
    });
    const transcript = el("section", { class: "transcript", "aria-label": "Transcript" },
        el("p", { class: "empty" }, "Loading the transcript…"));

    page.replaceChildren(
        el("header", { class: "video-head" },
            el("h1", {}, video.title),
            el("p", {}, [video.teacher, video.date && video.date.slice(0, 4), video.duration].filter(Boolean).join(" · ")),
            term ? el("p", {}, "Only the parts about ", el("a", { href: termUrl(term.id), lang: "pi" }, term.term), ". ",
                el("a", { href: videoUrl(video) }, "Show the whole talk")) : null
        ),
        el("div", { class: "video-layout" },
            el("div", { class: "video-side" },
                el("div", { class: "player" }, el("div", { id: "player" })),
                el("label", { class: "follow" },
                    el("input", { type: "checkbox", id: "follow", checked: "checked" }), " Scroll along with the video"),
                chapters.length ? el("nav", { class: "chapters", "aria-label": "Chapters" }, el("ol", {}, chapters)) : null
            ),
            transcript
        )
    );
    startPlayer(video.id, startAt);

    const finder = buildWordFinder(glossary.terms, data.spoken);
    let problem = "";
    try {
        cues = await loadTranscript(video, data.transcriptBase);
    } catch (error) {
        problem = error.message;
    }

    if (cues.length || parts) {
        transcript.replaceChildren(
            el("p", { class: "transcript-help" }, !cues.length ? "The words of this talk have not been added yet. Click a time to play that part. " + problem : [
                "Click a sentence to play the video from there. Click an underlined word for its meaning. ",
                video.transcriptNote ? video.transcriptNote : video.transcript ? "The transcript was made automatically by YouTube and may contain mistakes." : [
                    "The transcript was made automatically by the ",
                    el("a", { href: "https://podcast.sirimangalo.org/", target: "_blank", rel: "noopener" }, "Sirimangalo podcast site"),
                    " and may contain mistakes. The explanations in boxes are added by this site."]]),
            ...(parts ? renderParts(video, parts, finder) : renderTranscript(video, finder, cues))
        );
        // Opened from a term page at a certain moment: show that place.
        const heading = parts && document.getElementById("t" + startAt);
        if (heading) {
            if (params.has("t")) heading.scrollIntoView();
            return;
        }
        const first = startAt && cues.find(cue => cue.start >= startAt);
        if (first) {
            currentCue = first;
            first.node.classList.add("now");
            first.node.scrollIntoView({ block: "center" });
        }
    } else {
        transcript.replaceChildren(el("p", { class: "empty" }, "There is no transcript for this video yet. " + problem));
    }
}

renderVideo();
