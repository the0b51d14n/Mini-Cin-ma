const toggle = document.getElementById("menuToggle");
const mobileMenu = document.getElementById("mobileMenu");

if (toggle && mobileMenu) {
    toggle.addEventListener("click", e => {
        e.stopPropagation();
        mobileMenu.classList.toggle("open");
    });

    document.addEventListener("click", e => {
        if (!mobileMenu.contains(e.target) && !toggle.contains(e.target)) {
            mobileMenu.classList.remove("open");
        }
    });
}

const API_KEY = "a737d7a7";
const MOVIES_PER_LOAD = 10;
let LOCAL_MOVIES = {};

const ALL_TITLES = [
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

const searchInput = document.getElementById("searchInput");
const resultsContainer = document.getElementById("resultsContainer");
const suggestionsContainer = document.getElementById("suggestions");
const searchBtn = document.getElementById("searchBtn");

function slugify(text = "") {
    return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function normalize(str = "") {
    return str.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function formatRatingOn5(value10) {
    if (!value10 || value10 === "N/A") return "Non notée";
    const num = parseFloat(value10);
    if (isNaN(num)) return "Non notée";
    return `${Math.round((num / 10) * 5 * 10) / 10} / 5`;
}

function formatDateFR(date) {
    if (!date || date === "N/A") return "Non disponible";
    const d = new Date(date);
    return isNaN(d) ? "Non disponible" : d.toLocaleDateString("fr-FR");
}

async function loadLocalMovies() {
    try {
        const res = await fetch("data/moviessearch.json");
        LOCAL_MOVIES = await res.json();
    } catch (e) {
        console.error("Erreur chargement JSON local", e);
        LOCAL_MOVIES = {};
    }
}

function fuzzyMatch(title, query) {
    title = normalize(title);
    query = normalize(query);
    return title.includes(query);
}

async function fetchMovie(title) {
    try {
        const res = await fetch(`https://www.omdbapi.com/?apikey=${API_KEY}&t=${encodeURIComponent(title)}&plot=full&type=movie`);
        const data = await res.json();
        if (data.Response === "True") {
            return {
                title: data.Title,
                year: data.Year,
                poster: data.Poster !== "N/A" ? data.Poster : `Images/posters/${slugify(title)}.jpg`,
                plot: data.Plot,
                genre: data.Genre,
                actors: data.Actors,
                director: data.Director,
                rating: formatRatingOn5(data.imdbRating),
                dvd: formatDateFR(data.DVD)
            };
        }
    } catch { }

    const local = Object.values(LOCAL_MOVIES).find(m => normalize(m.title) === normalize(title));
    if (!local) return null;
    return {
        title: local.title,
        year: local.year || "Inconnue",
        poster: `Images/posters/${slugify(local.title)}.jpg`,
        plot: local.plot || "Non disponible",
        genre: local.genre || "Non disponible",
        actors: local.actors || "Non disponible",
        director: local.director || "Non disponible",
        rating: `${local.rating || 0} / 5`,
        dvd: formatDateFR(local.dvdRelease)
    };
}

function showModal(movie) {
    const modal = document.getElementById("movieModal");
    if (!modal) return;
    modal.classList.add("open");
    modal.querySelector("#modalPoster").src = movie.poster;
    modal.querySelector("#modalTitle").textContent = `${movie.title} (${movie.year})`;
    modal.querySelector("#modalDirector").innerHTML = `<span class="label">Réalisateur :</span> ${movie.director}`;
    modal.querySelector("#modalActors").innerHTML = `<span class="label">Acteurs :</span> ${movie.actors}`;
    modal.querySelector("#modalGenre").innerHTML = `<span class="label">Genre :</span> ${movie.genre}`;
    modal.querySelector("#modalRating").innerHTML = `<span class="label">Note :</span> ${movie.rating}`;
    modal.querySelector("#modalPlot").textContent = movie.plot;
}

function createCard(movie) {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
        <img src="${movie.poster}" alt="${movie.title}">
        <h3>${movie.title}</h3>
        <button class="btn-see">Voir plus</button>
    `;
    card.querySelector(".btn-see").addEventListener("click", () => showModal(movie));
    return card;
}

async function searchAndDisplay(query) {
    resultsContainer.innerHTML = "";
    suggestionsContainer.innerHTML = "";
    suggestionsContainer.style.display = "none";
    if (!query.trim()) return;

    const nq = normalize(query);
    let matches = ALL_TITLES.filter(title => fuzzyMatch(title, query));

    matches.sort((a, b) => {
        const na = normalize(a), nb = normalize(b);
        if (na.startsWith(nq) && !nb.startsWith(nq)) return -1;
        if (!na.startsWith(nq) && nb.startsWith(nq)) return 1;
        return na.localeCompare(nb, "fr", { sensitivity: "base" });
    });

    const movies = await Promise.all(matches.map(m => fetchMovie(m)));
    const validMovies = movies.filter(Boolean);

    if (validMovies.length) {
        resultsContainer.classList.add("movies-grid");
        validMovies.forEach(movie => resultsContainer.appendChild(createCard(movie)));
    } else {
        resultsContainer.innerHTML = "<p>Aucun résultat trouvé.</p>";
    }
}

async function handleSuggestions(query) {
    suggestionsContainer.innerHTML = "";
    if (!query.trim()) return suggestionsContainer.style.display = "none";

    const nq = normalize(query);
    let matches = ALL_TITLES.filter(title => fuzzyMatch(title, query));
    matches = matches.slice(0, 6);

    if (matches.length) {
        matches.forEach(title => {
            const div = document.createElement("div");
            div.className = "suggestion-item";
            div.textContent = title;
            div.onclick = () => searchAndDisplay(title);
            suggestionsContainer.appendChild(div);
        });
        suggestionsContainer.style.display = "block";
    } else {
        suggestionsContainer.innerHTML = "<div class='suggestion-empty'>Aucun résultat</div>";
        suggestionsContainer.style.display = "block";
    }
}

function debounce(fn, delay) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
    };
}

searchInput?.addEventListener("input", debounce(async () => {
    await handleSuggestions(searchInput.value.trim());
}, 200));

searchInput?.addEventListener("keydown", e => {
    if (e.key === "Enter") {
        e.preventDefault();
        searchAndDisplay(searchInput.value.trim());
        suggestionsContainer.style.display = "none";
    }
});

searchBtn?.addEventListener("click", e => {
    e.preventDefault();
    searchAndDisplay(searchInput.value.trim());
    suggestionsContainer.style.display = "none";
});

document.addEventListener("click", e => {
    if (!suggestionsContainer.contains(e.target) && e.target !== searchInput) {
        suggestionsContainer.style.display = "none";
    }
});

document.addEventListener("DOMContentLoaded", async () => {
    await loadLocalMovies();

    const q = new URLSearchParams(window.location.search).get("title");
    if (q) searchAndDisplay(q);

    const modal = document.getElementById("movieModal");
    const closeBtn = document.getElementById("closeModal");
    closeBtn?.addEventListener("click", () => modal.classList.remove("open"));
    modal?.addEventListener("click", e => { if (e.target === modal) modal.classList.remove("open"); });
});