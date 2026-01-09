"use strict";

const OMDB_API_KEY = "a737d7a7";
const OMDB_URL = "https://www.omdbapi.com/";
const CACHE_KEY = "moviesCache_v1";
const FALLBACK_JSON = "moviessearch.json";
const POSTER_FALLBACK_PATH = "Images/posters/";

const MOVIES = [
    "Mission: Impossible - The Final Reckoning",
    "Superman",
    "The Dark Knight",
    "Oppenheimer",
    "Dune",
    "Interstellar",
    "Inception",
    "Avatar",
    "Joker",
    "Gladiator",
    "Avengers: Endgame",
    "Avatar: The Way of Water",
    "Titanic",
    "Star Wars: The Force Awakens",
    "Jurassic World",
    "The Lion King",
    "Furious 7",
    "Frozen II",
    "Barbie",
    "Spider-Man: No Way Home",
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
];

const container = document.getElementById("moviesContainer");
const searchInput = document.getElementById("searchInput");
const suggestionsBox = document.getElementById("suggestions");

function safe(v) {
    return v && v !== "N/A" ? v : "—";
}

function slugify(str) {
    return str
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
}

function getFirstLetter(title) {
    const c = title.trim().charAt(0).toUpperCase();
    return /^[0-9]/.test(c) ? "#" : c;
}

function createCard(movie) {
    const letter = getFirstLetter(movie.Title);
    const poster =
        movie.Poster && movie.Poster !== "N/A"
            ? movie.Poster
            : `${POSTER_FALLBACK_PATH}${slugify(movie.Title)}.jpg`;

    return `
        <article class="film-card"
                 data-letter="${letter}"
                 data-title="${movie.Title}">
            <div class="film-poster">
                <img src="${poster}"
                     alt="Affiche ${movie.Title}"
                     loading="lazy"
                     onerror="this.src='${POSTER_FALLBACK_PATH}${slugify(movie.Title)}.jpg'">
            </div>
            <div class="film-content">
                <h2 class="film-title">${movie.Title}</h2>
                <ul class="film-infos">
                    <li><strong>Genre :</strong> ${safe(movie.Genre)}</li>
                    <li><strong>Acteurs :</strong> ${safe(movie.Actors)}</li>
                    <li><strong>Note :</strong> ${safe(movie.imdbRating)} / 10</li>
                    <li><strong>Sortie :</strong> ${safe(movie.Released)}</li>
                </ul>
            </div>
        </article>
    `;
}

async function loadMovies() {

    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
        const movies = JSON.parse(cached);

        movies
            .sort((a, b) => a.Title.localeCompare(b.Title, "fr"))
            .forEach(m =>
                container.insertAdjacentHTML("beforeend", createCard(m))
            );

        createAlphabetSidebar();
        syncAlphabetScroll();
        return;
    }

    const requests = MOVIES.map(title =>
        fetch(`${OMDB_URL}?t=${encodeURIComponent(title)}&apikey=${OMDB_API_KEY}`)
            .then(r => r.json())
            .catch(() => null)
    );

    const results = await Promise.allSettled(requests);
    const movies = [];

    results.forEach(res => {
        if (res.status === "fulfilled" && res.value && res.value.Response === "True") {
            movies.push(res.value);
        }
    });

    if (!movies.length) {
        try {
            const fallback = await fetch(FALLBACK_JSON).then(r => r.json());
            fallback
                .sort((a, b) => a.Title.localeCompare(b.Title, "fr"))
                .forEach(m =>
                    container.insertAdjacentHTML("beforeend", createCard(m))
                );
            localStorage.setItem(CACHE_KEY, JSON.stringify(fallback));
            createAlphabetSidebar();
            syncAlphabetScroll();
        } catch {
            console.error("Fallback JSON indisponible");
        }
        return;
    }

    movies.sort((a, b) => a.Title.localeCompare(b.Title, "fr"));
    movies.forEach(m =>
        container.insertAdjacentHTML("beforeend", createCard(m))
    );

    localStorage.setItem(CACHE_KEY, JSON.stringify(movies));
    createAlphabetSidebar();
    syncAlphabetScroll();
}

function createAlphabetSidebar() {
    const sidebar = document.createElement("div");
    sidebar.className = "alphabet-sidebar";

    const letters = ["#", ...Array.from({ length: 26 }, (_, i) =>
        String.fromCharCode(65 + i)
    )];

    letters.forEach(letter => {
        const btn = document.createElement("button");
        btn.textContent = letter;
        btn.dataset.letter = letter;

        btn.onclick = () => {
            const el = document.querySelector(`.film-card[data-letter="${letter}"]`);
            if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        };

        sidebar.appendChild(btn);
    });

    document.body.appendChild(sidebar);
}

function syncAlphabetScroll() {
    const buttons = document.querySelectorAll(".alphabet-sidebar button");

    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const letter = entry.target.dataset.letter;
                buttons.forEach(b =>
                    b.classList.toggle("active", b.dataset.letter === letter)
                );
            }
        });
    }, { threshold: 0.35 });

    document.querySelectorAll(".film-card").forEach(card =>
        observer.observe(card)
    );
}

function levenshtein(a, b) {
    if (Math.abs(a.length - b.length) > 1) return 2;

    const dp = Array.from({ length: a.length + 1 }, (_, i) =>
        Array(b.length + 1).fill(0)
    );

    for (let i = 0; i <= a.length; i++) dp[i][0] = i;
    for (let j = 0; j <= b.length; j++) dp[0][j] = j;

    for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
            dp[i][j] = Math.min(
                dp[i - 1][j] + 1,
                dp[i][j - 1] + 1,
                dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
            );
        }
    }

    return dp[a.length][b.length];
}

searchInput?.addEventListener("input", () => {
    const q = searchInput.value.trim().toLowerCase();
    suggestionsBox.innerHTML = "";

    if (!q) {
        suggestionsBox.style.display = "none";
        return;
    }

    const matches = MOVIES.filter(t =>
        levenshtein(t.toLowerCase(), q) <= 1 || t.toLowerCase().includes(q)
    ).slice(0, 5);

    if (!matches.length) {
        suggestionsBox.style.display = "none";
        return;
    }

    matches.forEach(title => {
        const div = document.createElement("div");
        div.className = "suggestion-item";
        div.textContent = title;
        div.onclick = () =>
            (window.location.href = `search.html?q=${encodeURIComponent(title)}`);
        suggestionsBox.appendChild(div);
    });

    suggestionsBox.style.display = "block";
});

document.querySelector(".search-form")?.addEventListener("submit", e => {
    e.preventDefault();
    if (searchInput.value.trim()) {
        window.location.href =
            `search.html?q=${encodeURIComponent(searchInput.value)}`;
    }
});

document.addEventListener("DOMContentLoaded", loadMovies);