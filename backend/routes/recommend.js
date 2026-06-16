const express = require('express');
const router  = express.Router();
const { spawn } = require('child_process');
const path    = require('path');
const fs      = require('fs');

// Load links.csv once at startup — movieId → tmdbId mapping
const linksPath = path.join(__dirname, '../../data/links.csv');
const linksData = fs.readFileSync(linksPath, 'utf8');
const linkMap   = {};

linksData.trim().split('\n').slice(1).forEach(line => {
    const cols = line.split(',');
    // cols[0] = movieId, cols[2] = tmdbId
    linkMap[cols[0]] = cols[2];
});

router.get('/', (req, res) => {
    const userId = req.query.userId || '1';
    const movie  = req.query.movie  || 'Toy Story (1995)';

    const scriptPath = path.join(__dirname, '../../ml/hybrid.py');
    const python     = spawn('python', [scriptPath, userId, movie]);

    let output = '';
    let error  = '';

    python.stdout.on('data', (data) => { output += data.toString(); });
    python.stderr.on('data', (data) => { error  += data.toString(); });

    python.on('close', (code) => {
        if (code !== 0) {
            return res.status(500).json({ error });
        }

        // Parse Python output into structured JSON
        const lines     = output.trim().split('\n').slice(1); // skip header
        const movies    = [];

        lines.forEach(line => {
            if (!line.trim()) return;
            const parts = line.trim().split(/\s{2,}/);
            if (parts.length < 4) return;

            // parts[0]=index, [1]=title, [2]=genres, [3]=score, [4]=reason
            const title  = parts[1];
            const genres = parts[2];
            const score  = parts[3];
            const reason = parts[4];

            // Find movieId by matching title in links
            // We'll handle this via title match in frontend using TMDB search
            movies.push({ title, genres, score, reason });
        });

        res.json(movies);
    });
});

module.exports = router;