const express = require('express');
const router  = express.Router();
const fs      = require('fs');
const path    = require('path');

// Load all movie titles once at startup
const moviesPath = path.join(__dirname, '../../data/movies.csv');
const lines      = fs.readFileSync(moviesPath, 'utf8').trim().split('\n');
const allMovies  = lines.slice(1).map(line => {
    const cols = line.split(',');
    return { movieId: cols[0], title: cols[1], genres: cols[2] };
});

// GET /search-movies?q=toy
// Returns up to 8 movies whose title contains the typed text (case-insensitive)
router.get('/', (req, res) => {
    const query = (req.query.q || '').toLowerCase().trim();

    if (!query) {
        return res.json([]);
    }

    const matches = allMovies
        .filter(m => m.title.toLowerCase().includes(query))
        .slice(0, 8);

    res.json(matches);
});

module.exports = router;