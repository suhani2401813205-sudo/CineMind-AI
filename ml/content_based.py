import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# ─── STEP 1: Load the movies file ───────────────────────────────────────────
movies = pd.read_csv('../data/movies.csv')
# movies DataFrame now looks like:
#   movieId | title              | genres
#   1       | Toy Story (1995)   | Adventure|Animation|Children|Comedy|Fantasy

# ─── STEP 2: Clean the genres column ────────────────────────────────────────
movies['genres_clean'] = movies['genres'].str.replace('|', ' ', regex=False)
# genres originally uses | as separator: "Adventure|Animation|Children"
# We replace | with space:              "Adventure Animation Children"
# Why? Because TF-IDF splits text by spaces to find individual words

# ─── STEP 3: TF-IDF — convert genres text into numbers ──────────────────────
tfidf = TfidfVectorizer()
tfidf_matrix = tfidf.fit_transform(movies['genres_clean'])
# TF-IDF gives each genre word a score for each movie
# Example result (simplified):
#             Action  Comedy  Drama  Sci-Fi
# Toy Story     0       0.8     0      0
# Interstellar  0.3      0      0     0.9
# Now every movie is represented as a row of numbers (a vector)

# ─── STEP 4: Cosine Similarity — compare every movie with every other ────────
cosine_sim = cosine_similarity(tfidf_matrix, tfidf_matrix)
# This gives us a big table: how similar is movie A to movie B?
# Score is between 0 (totally different) and 1 (identical genres)
# Example:
#              Toy Story  Jumanji  Interstellar
# Toy Story       1.0      0.85       0.1
# Jumanji         0.85     1.0        0.05
# Interstellar    0.1      0.05       1.0

# ─── STEP 5: Create a quick lookup — title → row number ─────────────────────
indices = pd.Series(movies.index, index=movies['title'])
# This lets us do: indices["Toy Story (1995)"] → 0
# So we know Toy Story is in row 0 of our similarity table

# ─── STEP 6: The recommendation function ────────────────────────────────────
def recommend_by_movie(title, n=10):
    # Check if movie exists in our data
    if title not in indices:
        return f"Movie '{title}' not found."

    # Get the row number for this movie
    idx = indices[title]
    # e.g. for "Toy Story (1995)", idx = 0

    # Get similarity scores of this movie vs ALL other movies
    sim_scores = list(enumerate(cosine_sim[idx]))
    # sim_scores looks like: [(0, 1.0), (1, 0.85), (2, 0.1), ...]
    # Each tuple: (movie_row_number, similarity_score)

    # Sort by similarity score, highest first
    sim_scores = sorted(sim_scores, key=lambda x: x[1], reverse=True)

    # Skip index 0 because that's the movie itself (similarity = 1.0)
    sim_scores = sim_scores[1:n+1]

    # Extract just the row numbers
    movie_indices = [i[0] for i in sim_scores]

    # Return the actual movie titles and genres
    return movies[['title', 'genres']].iloc[movie_indices]

# ─── TEST ────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    print(recommend_by_movie("Toy Story (1995)"))