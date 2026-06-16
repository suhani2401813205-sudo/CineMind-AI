const express = require('express');
const router  = express.Router();
const fs      = require('fs');
const path    = require('path');

// GET /movies
// Reads movies.csv and sends back a JSON list of all movies
router.get('/', (req, res) => {

    // Build path to data/movies.csv from this file's location
    const filePath = path.join(__dirname, '../../data/movies.csv');

    // Read the file
    fs.readFile(filePath, 'utf8', (err, data) => {
        if (err) {
            return res.status(500).json({ error: 'Could not read movies.csv' });
        }

        // Split CSV into lines
        const lines = data.trim().split('\n');

        // First line is the header: movieId,title,genres — skip it
        const header = lines[0].split(',');

        // Convert each remaining line into an object
        const movies = lines.slice(1).map(line => {
            const cols = line.split(',');
            return {
                movieId : cols[0],
                title   : cols[1],
                genres  : cols[2]
            };
        });

        res.json(movies);
    });
});

module.exports = router;