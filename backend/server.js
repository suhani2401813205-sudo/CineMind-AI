const express = require('express');
const cors    = require('cors');

// Fix: use the correct path relative to server.js location
const moviesRoute    = require('./routes/movies');
const recommendRoute = require('./routes/recommend');

const app  = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

app.use('/movies',    moviesRoute);
app.use('/recommend', recommendRoute);

app.listen(PORT, () => {
    console.log(`CineMind AI backend running on http://localhost:${PORT}`);
});