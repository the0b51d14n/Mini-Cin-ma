const toggle = document.getElementById("menuToggle");
const mobileMenu = document.getElementById("mobileMenu");

if (toggle && mobileMenu) {
    toggle.addEventListener("click", (e) => {
        e.stopPropagation();
        mobileMenu.classList.toggle("open");
    });

    document.addEventListener("click", (e) => {
        if (!mobileMenu.contains(e.target) && !toggle.contains(e.target)) {
            mobileMenu.classList.remove("open");
        }
    });
}

const FILMS = {
    tendances: [
        "Mission: Impossible - The Final Reckoning",
        "Superman",
        "The Dark Knight",
        "Oppenheimer",
        "Dune",
        "Interstellar",
        "Inception",
        "Avatar",
        "Joker",
        "Gladiator"
    ],
    boxoffice: [
        "Avengers: Endgame",
        "Avatar: The Way of Water",
        "Titanic",
        "Star Wars: The Force Awakens",
        "Jurassic World",
        "The Lion King",
        "Furious 7",
        "Frozen II",
        "Barbie",
        "Spider-Man: No Way Home"
    ],
    sorties: [
        "Zootopia 2",
        "Wicked: For Good",
        "Frankenstein",
        "Running Man",
        "Insaisissables 3",
        "Predator: Badlands",
        "Bugonia",
        "Dossier 137",
        "L'Inconnu de la Grande Arche",
        "Les Aigles de la République",
        "Des preuves d'amour",
        "Jean Valjean",
        "Opus",
        "Le Roi des rois"
    ]
};

const API_KEY = "a737d7a7";
const MOVIES_PER_LOAD = 7;
const LOCAL_JSON_PATH = "data/moviessearch.json";
let LOCAL_MOVIES = {};

async function loadLocalMovies() {
    try {
        const res = await fetch(LOCAL_JSON_PATH);
        LOCAL_MOVIES = await res.json();
    } catch {
        LOCAL_MOVIES = {};
    }
}

function shuffle(arr) {
    return [...arr].sort(() => Math.random() - 0.5);
}

function slugify(text = "") {
    return text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
}

function imageExists(src) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(src);
        img.onerror = () => resolve(null);
        img.src = src;
    });
}

function formatDateFR(date) {
    if (!date || date === "N/A") return "Non disponible";
    const d = new Date(date);
    return isNaN(d) ? "Non disponible" : d.toLocaleDateString("fr-FR");
}

function ratingToFive(source, rating) {
    if (!rating || rating === "N/A") return "N/A";
    if (source === "omdb") return (parseFloat(rating) / 2).toFixed(1);
    if (source === "json") return parseFloat(rating).toFixed(1);
    return "N/A";
}

async function getPoster(title) {
    try {
        const res = await fetch(`https://www.omdbapi.com/?apikey=${API_KEY}&t=${encodeURIComponent(title)}`);
        const data = await res.json();
        if (data.Poster && data.Poster !== "N/A") return data.Poster;
    } catch { }

    const base = `Images/posters/${slugify(title)}`;
    const formats = [".webp", ".jpg", ".png"];
    for (const ext of formats) {
        const local = await imageExists(base + ext);
        if (local) return local;
    }
    return "Images/placeholder.jpg";
}

let modal = null;
function createModal() {
    const div = document.createElement("div");
    div.className = "modal-overlay";
    div.id = "movieModal";

    div.innerHTML = `
        <div class="modal-content">
            <button class="modal-close">✕</button>
            <div class="modal-body">
                <div class="modal-left">
                    <img id="modalPoster" alt="">
                </div>
                <div class="modal-right">
                    <h2 id="modalTitle"></h2>
                    <p><strong>Note :</strong> <span id="modalRating"></span>/5</p>
                    <p><strong>Genre :</strong> <span id="modalGenre"></span></p>
                    <p><strong>Acteurs :</strong> <span id="modalActors"></span></p>
                    <p><strong>Date DVD :</strong> <span id="modalDVD"></span></p>
                    <p id="modalPlot" class="modal-plot"></p>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(div);

    div.querySelector(".modal-close").onclick = () => div.classList.remove("open");
    div.addEventListener("click", e => { if (e.target === div) div.classList.remove("open"); });

    return div;
}

function findLocalMovieByTitle(title) {
    for (const cat of Object.keys(FILMS)) {
        for (const t of FILMS[cat]) {
            if (t.toLowerCase() === title.toLowerCase()) {
                return {
                    title: t,
                    poster: `Images/posters/${slugify(t)}.jpg`,
                    plot: "Synopsis non disponible",
                    genre: "Non disponible",
                    actors: "Non disponible",
                    dvdRelease: null,
                    rating: null
                };
            }
        }
    }

    for (const key of Object.keys(LOCAL_MOVIES)) {
        const movie = LOCAL_MOVIES[key];
        if (movie.title && movie.title.toLowerCase() === title.toLowerCase()) return movie;
    }

    return null;
}

async function openMoviePopup(title) {
    if (!modal) modal = createModal();

    const posterImg = modal.querySelector("#modalPoster");
    const titleEl = modal.querySelector("#modalTitle");
    const plotEl = modal.querySelector("#modalPlot");
    const ratingEl = modal.querySelector("#modalRating");
    const genreEl = modal.querySelector("#modalGenre");
    const actorsEl = modal.querySelector("#modalActors");
    const dvdEl = modal.querySelector("#modalDVD");

    modal.classList.add("open");

    titleEl.textContent = "Chargement...";
    posterImg.src = "";
    plotEl.textContent = "";
    ratingEl.textContent = "";
    genreEl.textContent = "";
    actorsEl.textContent = "";
    dvdEl.textContent = "";

    let film = null;
    let source = null;

    try {
        const res = await fetch(`https://www.omdbapi.com/?apikey=${API_KEY}&t=${encodeURIComponent(title)}&plot=full`);
        const data = await res.json();
        if (data.Response === "True") { film = data; source = "omdb"; }
    } catch { }

    if (!film) {
        film = findLocalMovieByTitle(title);
        source = film ? "json" : null;
    }

    if (film && source === "omdb") {
        posterImg.src = film.Poster !== "N/A" ? film.Poster : "Images/placeholder.jpg";
        titleEl.textContent = film.Title;
        plotEl.textContent = film.Plot || "Synopsis non disponible";
        genreEl.textContent = film.Genre || "Non disponible";
        actorsEl.textContent = film.Actors || "Non disponible";
        dvdEl.textContent = formatDateFR(film.DVD);
        ratingEl.textContent = ratingToFive("omdb", film.imdbRating);
        return;
    }

    if (film && source === "json") {
        posterImg.src = film.poster || "Images/placeholder.jpg";
        titleEl.textContent = film.title;
        plotEl.textContent = film.plot || "Synopsis non disponible";
        genreEl.textContent = film.genre || "Non disponible";
        actorsEl.textContent = film.actors || "Non disponible";
        dvdEl.textContent = formatDateFR(film.dvdRelease);
        ratingEl.textContent = ratingToFive("json", film.rating);
        return;
    }

    titleEl.textContent = title;
    plotEl.textContent = "Informations non disponibles pour ce film.";
    ratingEl.textContent = "N/A";
    genreEl.textContent = "Non disponible";
    actorsEl.textContent = "Non disponible";
    dvdEl.textContent = "Non disponible";
}

function createCard(title, poster) {
    const card = document.createElement("div");
    card.className = "card";

    const img = document.createElement("img");
    img.src = poster;
    img.alt = title;
    img.loading = "lazy";

    const h3 = document.createElement("h3");
    h3.textContent = title;

    const btn = document.createElement("button");
    btn.className = "btn-see";
    btn.textContent = "Voir le film";

    btn.addEventListener("click", (e) => {
        e.stopPropagation();
        openMoviePopup(title);
    });

    card.addEventListener("click", () => openMoviePopup(title));

    card.append(img, h3, btn);
    return card;
}

async function loadRandom(cat, container) {
    container.innerHTML = "";
    const picks = shuffle(FILMS[cat]).slice(0, MOVIES_PER_LOAD);
    for (const title of picks) {
        const poster = await getPoster(title);
        container.appendChild(createCard(title, poster));
    }
}

document.addEventListener("DOMContentLoaded", async () => {
    await loadLocalMovies();
    for (const cat of Object.keys(FILMS)) {
        const container = document.getElementById(`cat-${cat}`);
        if (container) await loadRandom(cat, container);
    }
});

document.querySelectorAll(".btn-more").forEach((btn) => {
    btn.addEventListener("click", async () => {
        const cat = btn.dataset.cat;
        const container = document.getElementById(`cat-${cat}`);
        btn.disabled = true;
        btn.textContent = "Chargement...";
        await loadRandom(cat, container);
        btn.textContent = "Charger plus";
        btn.disabled = false;
    });
});

const input = document.getElementById("searchInput");
const suggestions = document.getElementById("suggestions");
let debounceTimer = null;

function normalize(text = "") {
    return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function fuzzyMatch(str, query) {
    str = normalize(str);
    query = normalize(query);
    let i = 0, j = 0;
    while (i < str.length && j < query.length) {
        if (str[i] === query[j]) j++;
        i++;
    }
    return j === query.length;
}

async function searchFilms(query) {
    if (!query.trim()) return [];
    const allTitles = [...Object.values(FILMS).flat(), ...Object.values(LOCAL_MOVIES).map(m => m.title)];
    const matches = [];

    for (const title of allTitles) {
        if (title && fuzzyMatch(title, query)) {
            matches.push({ title });
            if (matches.length >= 6) break; // limite UX
        }
    }

    return matches;
}

function showSuggestions(results) {
    suggestions.innerHTML = "";
    suggestions.style.display = results.length ? "block" : "none";
    if (!results.length) {
        suggestions.innerHTML = "<div class='suggestion-empty'>Aucun résultat</div>";
        return;
    }

    results.forEach(film => {
        const title = film.title;
        const div = document.createElement("div");
        div.className = "suggestion-item";
        div.textContent = title;
        div.addEventListener("click", () => {
            window.location.href = `search.html?title=${encodeURIComponent(title)}`;
        });
        suggestions.appendChild(div);
    });
}

input.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(async () => {
        const results = await searchFilms(input.value);
        showSuggestions(results);
    }, 200);
});

input.addEventListener("keydown", async (e) => {
    if (e.key === "Enter") {
        e.preventDefault();
        const results = await searchFilms(input.value);
        if (results.length) window.location.href = `search.html?title=${encodeURIComponent(results[0].title)}`;
    }
});

document.addEventListener("click", (e) => {
    if (!suggestions.contains(e.target) && e.target !== input) {
        suggestions.style.display = "none";
    }
});

const scrollTopLink = document.getElementById("scrollTop");
if (scrollTopLink) {
    scrollTopLink.addEventListener("click", (e) => {
        if (window.location.pathname.endsWith("index.html") || window.location.pathname === "/") {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
    });
}