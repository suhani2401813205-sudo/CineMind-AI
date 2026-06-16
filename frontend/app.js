// Paste your TMDB API key here
const TMDB_KEY = 'b96294856aa9e6039aeb7f0f47e81e9e';

async function getRecommendations() {
    const userId     = document.getElementById('userId').value.trim();
    const movieTitle = document.getElementById('movieTitle').value.trim();

    if (!userId || !movieTitle) {
        alert('Please enter both a User ID and a movie title.');
        return;
    }

    document.getElementById('loading').classList.remove('hidden');
    document.getElementById('results').innerHTML = '';

    try {
        const url      = `http://localhost:5000/recommend?userId=${userId}&movie=${encodeURIComponent(movieTitle)}`;
        const response = await fetch(url);
        const movies   = await response.json();

        document.getElementById('loading').classList.add('hidden');

        // For each movie, fetch its poster from TMDB then show the card
        for (const movie of movies) {
            await showCard(movie);
        }

    } catch (err) {
        document.getElementById('loading').classList.add('hidden');
        document.getElementById('results').innerHTML =
            `<p class="error">Could not connect to backend. Is server.js running?</p>`;
    }
}

async function showCard(movie) {
    const resultsDiv = document.getElementById('results');

    // Extract just the title text without year e.g. "Toy Story (1995)" → "Toy Story"
    const cleanTitle = movie.title.replace(/\(\d{4}\)/, '').trim();

    // Search TMDB for this movie to get poster + overview
    let posterUrl = null;
    let overview  = '';
    let year      = '';

    try {
        const tmdbRes  = await fetch(
            `https://api.themoviedb.org/3/search/movie?api_key=${TMDB_KEY}&query=${encodeURIComponent(cleanTitle)}`
        );
        const tmdbData = await tmdbRes.json();

        if (tmdbData.results && tmdbData.results.length > 0) {
            const top    = tmdbData.results[0];
            posterUrl    = top.poster_path
                ? `https://image.tmdb.org/t/p/w300${top.poster_path}`
                : null;
            overview = top.overview || '';
            year     = top.release_date ? top.release_date.split('-')[0] : '';
        }
    } catch (e) {
        // If TMDB fails, just show card without poster
    }

    // Score as percentage for the bar (scores are 0–1)
    const scorePercent = Math.round(parseFloat(movie.score) * 100);

    // Build the card
    const card = document.createElement('div');
    card.className = 'card';

    card.innerHTML = `
        ${posterUrl
            ? `<img src="${posterUrl}" alt="${movie.title}" loading="lazy"/>`
            : `<div class="no-poster">🎬</div>`
        }
        <div class="card-body">
            <h3>${movie.title}</h3>
            ${year ? `<div class="genres">${year} &nbsp;·&nbsp; ${movie.genres.replace(/\|/g, ', ')}</div>` : `<div class="genres">${movie.genres.replace(/\|/g, ', ')}</div>`}
            <div class="score">Match score: ${scorePercent}%</div>
            <div class="score-bar">
                <div class="score-bar-fill" style="width: ${scorePercent}%"></div>
            </div>
            ${overview ? `<div class="score" style="color:#bbb;font-size:0.75rem;line-height:1.4">${overview.slice(0, 100)}...</div>` : ''}
            <div class="reason">${movie.reason}</div>
        </div>
    `;

    resultsDiv.appendChild(card);
}