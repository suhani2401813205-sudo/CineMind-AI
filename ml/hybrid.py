import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# ─── STEP 1: Load data ───────────────────────────────────────────────────────
movies  = pd.read_csv('../data/movies.csv')
ratings = pd.read_csv('../data/ratings.csv')

# ─── STEP 2: Content-Based setup (same as content_based.py) ─────────────────
movies['genres_clean'] = movies['genres'].str.replace('|', ' ', regex=False)
tfidf        = TfidfVectorizer()
tfidf_matrix = tfidf.fit_transform(movies['genres_clean'])
cosine_sim   = cosine_similarity(tfidf_matrix, tfidf_matrix)
indices      = pd.Series(movies.index, index=movies['title'])

# ─── STEP 3: Collaborative setup (same as collaborative.py) ─────────────────
user_movie_matrix = ratings.pivot_table(
    index='userId', columns='movieId', values='rating'
).fillna(0)
user_sim    = cosine_similarity(user_movie_matrix)
user_sim_df = pd.DataFrame(
    user_sim,
    index=user_movie_matrix.index,
    columns=user_movie_matrix.index
)

# ─── STEP 4: Popularity score for every movie ────────────────────────────────
# We calculate average rating + how many people rated it
# A movie with 4.5 stars from 500 people is better than 5 stars from 2 people
popularity = ratings.groupby('movieId').agg(
    avg_rating  = ('rating', 'mean'),
    num_ratings = ('rating', 'count')
).reset_index()

# Normalize both columns to 0–1 scale so we can combine them fairly
popularity['avg_rating_norm']  = popularity['avg_rating']  / popularity['avg_rating'].max()
popularity['num_ratings_norm'] = popularity['num_ratings'] / popularity['num_ratings'].max()

# Popularity score = 60% average rating + 40% number of ratings
popularity['popularity_score'] = (
    0.6 * popularity['avg_rating_norm'] +
    0.4 * popularity['num_ratings_norm']
)

# ─── STEP 5: The hybrid recommendation function ───────────────────────────────
def hybrid_recommend(user_id, liked_movie_title, n=10):
    results = []

    # --- Content-Based: find movies similar to liked_movie_title ---
    if liked_movie_title in indices:
        idx        = indices[liked_movie_title]
        sim_scores = list(enumerate(cosine_sim[idx]))
        sim_scores = sorted(sim_scores, key=lambda x: x[1], reverse=True)[1:21]
        # We get top 20 similar movies first, we'll filter later

        for movie_idx, sim_score in sim_scores:
            movie_row = movies.iloc[movie_idx]
            movie_id  = movie_row['movieId']

            # Get popularity score for this movie (default 0 if not found)
            pop_row   = popularity[popularity['movieId'] == movie_id]
            pop_score = pop_row['popularity_score'].values[0] if len(pop_row) > 0 else 0

            # Final score = 50% content similarity + 50% popularity
            final_score = (0.5 * sim_score) + (0.5 * pop_score)

            # Build the reason string — this is the Explainable AI part
            reason = f"Similar to '{liked_movie_title}' and highly rated"

            results.append({
                'title'      : movie_row['title'],
                'genres'     : movie_row['genres'],
                'score'      : round(final_score, 3),
                'reason'     : reason
            })

    # --- Collaborative: find movies liked by similar users ---
    if user_id in user_sim_df.index:
        similar_users  = user_sim_df[user_id].sort_values(ascending=False)[1:6].index
        similar_ratings = user_movie_matrix.loc[similar_users]
        user_rated     = user_movie_matrix.loc[user_id]
        unrated        = user_rated[user_rated == 0].index
        avg_scores     = similar_ratings[unrated].mean().sort_values(ascending=False).head(20)

        for movie_id, collab_score in avg_scores.items():
            movie_row = movies[movies['movieId'] == movie_id]
            if len(movie_row) == 0:
                continue
            movie_row = movie_row.iloc[0]

            pop_row   = popularity[popularity['movieId'] == movie_id]
            pop_score = pop_row['popularity_score'].values[0] if len(pop_row) > 0 else 0

            # Normalize collab score to 0-1 (ratings go up to 5)
            collab_norm = collab_score / 5.0

            # Final score = 50% collaborative + 50% popularity
            final_score = (0.5 * collab_norm) + (0.5 * pop_score)

            reason = "Users with similar taste watched this"

            results.append({
                'title'  : movie_row['title'],
                'genres' : movie_row['genres'],
                'score'  : round(final_score, 3),
                'reason' : reason
            })

    # --- Combine, remove duplicates, sort by score ---
    results_df = pd.DataFrame(results)
    results_df = results_df.drop_duplicates(subset='title')
    results_df = results_df.sort_values('score', ascending=False).head(n)
    results_df = results_df.reset_index(drop=True)

    return results_df

# ─── TEST ──────────────────────────────────────────────────────────────────

# ─── Accept arguments from command line (called by Node.js) ──────────────────
import sys

if __name__ == "__main__":
    import sys
    user_id     = int(sys.argv[1]) if len(sys.argv) > 1 else 1
    movie_title = sys.argv[2]      if len(sys.argv) > 2 else "Toy Story (1995)"

    result = hybrid_recommend(user_id=user_id, liked_movie_title=movie_title)

    # Print with genres included this time
    print(result[['title', 'genres', 'score', 'reason']].to_string())