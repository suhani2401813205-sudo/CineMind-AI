const express = require('express');
const cors    = require('cors');

const moviesRoute    = require('./routes/movies');
const recommendRoute = require('./routes/recommend');
const popularRoute    = require('./routes/popular');
const searchRoute     = require('./routes/search');

const app  = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

app.use('/movies',        moviesRoute);
app.use('/recommend',     recommendRoute);
app.use('/popular',       popularRoute);
app.use('/search-movies', searchRoute);

app.listen(PORT, () => {
    console.log(`CineMind AI backend running on http://localhost:${PORT}`);
});