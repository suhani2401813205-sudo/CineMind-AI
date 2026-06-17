const express = require('express');
const router  = express.Router();
const fs      = require('fs');
const path    = require('path');

// GET /popular
// Returns top 10 popular movies based on average rating + number of ratings
router.get('/', (req, res) => {

    const moviesPath  = path.join(__dirname, '../../data/movies.csv');
    const ratingsPath = path.join(__dirname, '../../data/ratings.csv');

    const moviesData  = fs.readFileSync(moviesPath, 'utf8').trim().split('\n');
    const ratingsData = fs.readFileSync(ratingsPath, 'utf8').trim().split('\n');

    // Build movies lookup: movieId → { title, genres }
    const movies = {};
    moviesData.slice(1).forEach(line => {
        const cols = line.split(',');
        movies[cols[0]] = { title: cols[1], genres: cols[2] };
    });

    // Calculate avg rating + count per movie
    const stats = {};
    ratingsData.slice(1).forEach(line => {
        const cols    = line.split(',');
        const movieId = cols[1];
        const rating  = parseFloat(cols[2]);

        if (!stats[movieId]) stats[movieId] = { sum: 0, count: 0 };
        stats[movieId].sum   += rating;
        stats[movieId].count += 1;
    });

    // Calculate popularity score: 60% avg rating + 40% number of ratings (normalized)
    const maxCount = Math.max(...Object.values(stats).map(s => s.count));

    const popularList = Object.keys(stats)
        .filter(id => stats[id].count >= 20)  // only well-known movies
        .map(id => {
            const avg        = stats[id].sum / stats[id].count;
            const countNorm  = stats[id].count / maxCount;
            const avgNorm    = avg / 5;
            const score       = (0.6 * avgNorm) + (0.4 * countNorm);

            return {
                movieId : id,
                title   : movies[id]?.title  || 'Unknown',
                genres  : movies[id]?.genres || '',
                score   : score.toFixed(3)
            };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);

    res.json(popularList);
});

module.exports = router;