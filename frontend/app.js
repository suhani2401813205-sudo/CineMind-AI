const TMDB_KEY = 'b96294856aa9e6039aeb7f0f47e81e9e';

let currentMovies = [];
let debounceTimer = null;

// ─── Run on page load ─────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
    loadTrending();
    setupAutocomplete();
});

// ─── Load trending movies row ───────────────────────────────────────────────
async function loadTrending() {
    try {
        const res    = await fetch('http://localhost:5000/popular');
        const movies = await res.json();

        const trendingDiv = document.getElementById('trending');
        trendingDiv.innerHTML = '';

       for (const movie of movies) {
    await showCard(movie, trendingDiv, 'Popularity');
}
    } catch (err) {
        document.getElementById('trending').innerHTML =
            '<p class="error">Could not load trending movies.</p>';
    }
}

// ─── Autocomplete typing handler ────────────────────────────────────────────
function setupAutocomplete() {
    const input       = document.getElementById('movieTitle');
    const suggestions = document.getElementById('suggestions');

    input.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        const query = input.value.trim();

        if (query.length < 2) {
            suggestions.classList.add('hidden');
            return;
        }

        // Wait 300ms after typing stops before searching (avoids spamming server)
        debounceTimer = setTimeout(async () => {
            const res     = await fetch(`http://localhost:5000/search-movies?q=${encodeURIComponent(query)}`);
            const matches = await res.json();

            if (matches.length === 0) {
                suggestions.classList.add('hidden');
                return;
            }

            suggestions.innerHTML = matches.map(m =>
                `<div class="suggestion-item" data-title="${m.title}">${m.title}</div>`
            ).join('');

            suggestions.classList.remove('hidden');

            // Click a suggestion → fill input and search
            suggestions.querySelectorAll('.suggestion-item').forEach(item => {
                item.addEventListener('click', () => {
                    input.value = item.dataset.title;
                    suggestions.classList.add('hidden');
                    getRecommendations();
                });
            });
        }, 300);
    });

    // Hide suggestions when clicking elsewhere
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.autocomplete-wrapper')) {
            suggestions.classList.add('hidden');
        }
    });
}

// ─── Main recommendation fetch ──────────────────────────────────────────────
async function getRecommendations() {
    const userIdField = document.getElementById('userId').value.trim();
    const userId       = userIdField || '1'; // default to user 1 if left empty
    const movieTitle   = document.getElementById('movieTitle').value.trim();

    if (!movieTitle) {
        alert('Please enter a movie you like.');
        return;
    }

    document.getElementById('loading').classList.remove('hidden');
    document.getElementById('results').innerHTML = '';
   document.getElementById('resultsSection').classList.remove('hidden');

    try {
        const url      = `http://localhost:5000/recommend?userId=${userId}&movie=${encodeURIComponent(movieTitle)}`;
        const response = await fetch(url);
        const movies   = await response.json();

        document.getElementById('loading').classList.add('hidden');

        currentMovies = movies;
        renderGenreFilters(movies);

        const resultsDiv = document.getElementById('results');
        for (const movie of movies) {
            await showCard(movie, resultsDiv);
        }

    } catch (err) {
        document.getElementById('loading').classList.add('hidden');
        document.getElementById('results').innerHTML =
            `<p class="error">Could not connect to backend. Is server.js running?</p>`;
    }
}

// ─── Genre filter buttons ────────────────────────────────────────────────────
function renderGenreFilters(movies) {
    const filterDiv = document.getElementById('genreFilters');
    filterDiv.innerHTML = '';

    const allGenres = new Set();
    movies.forEach(m => {
        m.genres.split('|').forEach(g => allGenres.add(g.trim()));
    });

    const allBtn = document.createElement('button');
    allBtn.textContent = 'All';
    allBtn.className   = 'genre-btn active';
    allBtn.onclick      = () => filterByGenre('All', allBtn);
    filterDiv.appendChild(allBtn);

    allGenres.forEach(genre => {
        const btn = document.createElement('button');
        btn.textContent = genre;
        btn.className   = 'genre-btn';
        btn.onclick      = () => filterByGenre(genre, btn);
        filterDiv.appendChild(btn);
    });
}

async function filterByGenre(genre, clickedBtn) {
    document.querySelectorAll('.genre-btn').forEach(b => b.classList.remove('active'));
    clickedBtn.classList.add('active');

    const resultsDiv = document.getElementById('results');
    resultsDiv.innerHTML = '';

    const filtered = genre === 'All'
        ? currentMovies
        : currentMovies.filter(m => m.genres.includes(genre));

    for (const movie of filtered) {
        await showCard(movie, resultsDiv);
    }
}
// Converts "Shawshank Redemption, The (1994)" → "The Shawshank Redemption (1994)"
function formatTitle(title) {
    const match = title.match(/^(.*),\s(The|A|An)\s(\(\d{4}\))$/);
    if (match) {
        return `${match[2]} ${match[1]} ${match[3]}`;
    }
    return title;
}

// ─── Movie card builder (now takes a target container) ──────────────────────
async function showCard(movie, container, label = 'Match score') {
    const cleanTitle = movie.title.replace(/\(.*?\)/g, '').trim();

    let posterUrl   = null;
    let overview    = '';
    let releaseYear = '';
    let rating      = null;

    try {
        const yearMatch  = movie.title.match(/\((\d{4})\)/);
        const targetYear = yearMatch ? yearMatch[1] : '';

        let tmdbRes  = await fetch(
            `https://api.themoviedb.org/3/search/movie?api_key=${TMDB_KEY}&query=${encodeURIComponent(cleanTitle)}&year=${targetYear}`
        );
        let tmdbData = await tmdbRes.json();

        if (!tmdbData.results || tmdbData.results.length === 0) {
            tmdbRes  = await fetch(
                `https://api.themoviedb.org/3/search/movie?api_key=${TMDB_KEY}&query=${encodeURIComponent(cleanTitle)}`
            );
            tmdbData = await tmdbRes.json();
        }

        if (tmdbData.results && tmdbData.results.length > 0) {
            const top   = tmdbData.results[0];
            posterUrl   = top.poster_path
                ? `https://image.tmdb.org/t/p/w500${top.poster_path}`
                : null;
            overview    = top.overview || '';
            releaseYear = top.release_date ? top.release_date.split('-')[0] : '';
            rating      = top.vote_average ? top.vote_average.toFixed(1) : null;
        }
    } catch (e) {
        // No poster fallback shown below
    }

    const scorePercent = movie.score ? Math.round(parseFloat(movie.score) * 100) : null;

    const card = document.createElement('div');
    card.className = 'card';

    card.innerHTML = `
    ${posterUrl
        ? `<img src="${posterUrl}" alt="${movie.title}" loading="lazy"/>`
        : `<div class="no-poster">🎬</div>`
    }
    <div class="card-body">
        <h3>${formatTitle(movie.title)}</h3>
<div class="genres">${releaseYear ? releaseYear + ' · ' : ''}${movie.genres.replace(/\|/g, ', ')}</div>
        ${rating ? `<div class="rating">⭐ ${rating}/10</div>` : ''}
        ${scorePercent !== null ? `
           <div class="score-label">${label}: ${scorePercent}%</div>
            <div class="score-bar">
                <div class="score-bar-fill" style="width: ${scorePercent}%"></div>
            </div>
        ` : ''}
        ${overview ? `<div class="overview">${overview.slice(0, 100)}...</div>` : ''}
        ${movie.reason ? `<div class="reason">${movie.reason}</div>` : ''}
    </div>
`;

    container.appendChild(card);
}