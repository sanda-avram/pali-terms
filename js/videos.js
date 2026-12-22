// Pāḷi Terms: list of videos (videos.html)

async function renderVideos() {
    const list = document.getElementById("video-list");
    try {
        const data = await loadVideos();
        list.replaceChildren(el("ul", { class: "video-grid" },
            data.videos.map(video => el("li", {}, videoCard(video)))));
    } catch (error) {
        list.replaceChildren(el("p", { class: "empty" }, "Could not load the list of videos. " + error.message));
    }
}

renderVideos();
