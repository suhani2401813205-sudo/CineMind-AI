import pandas as pd
from sklearn.metrics.pairwise import cosine_similarity

# ─── STEP 1: Load both files ─────────────────────────────────────────────────
movies  = pd.read_csv('../data/movies.csv')
ratings = pd.read_csv('../data/ratings.csv')
# ratings.csv looks like:
#   userId | movieId | rating | timestamp
#   1      | 1       | 4.0    | 964982703
#   1      | 3       | 4.0    | 964981247

# ─── STEP 2: Build user-item matrix ──────────────────────────────────────────
user_movie_matrix = ratings.pivot_table(
    index='userId',    # each row = one user
    columns='movieId', # each column = one movie
    values='rating'    # cell value = the rating that user gave that movie
).fillna(0)            # if user didn't rate a movie, put 0

# Result looks like:
#         movieId→  1     2     3
# userId↓
# 1                4.0   0.0   4.0
# 2                0.0   3.5   0.0
# 3                5.0   0.0   2.0
# Each row is basically a user's "taste profile"

# ─── STEP 3: Find similarity between users ───────────────────────────────────
user_sim = cosine_similarity(user_movie_matrix)
# Same idea as content_based.py but now we compare USERS not movies
# Score 1.0 = two users rated exactly the same movies similarly
# Score 0.0 = nothing in common

user_sim_df = pd.DataFrame(
    user_sim,
    index=user_movie_matrix.index,   # row labels = userId
    columns=user_movie_matrix.index  # column labels = userId
)
# Now we can do: user_sim_df[1][2] → similarity score between user 1 and user 2

# ─── STEP 4: The recommendation function ─────────────────────────────────────
def recommend_for_user(user_id, n=10):
    if user_id not in user_sim_df.index:
        return f"User {user_id} not found."

    # Find the 5 most similar users to this user
    # [1:6] means skip index 0 — that's the user themselves (similarity = 1.0)
    similar_users = user_sim_df[user_id].sort_values(ascending=False)[1:6].index
    # e.g. similar_users = [42, 78, 130, 201, 355]

    # Get all the ratings those 5 similar users gave
    similar_ratings = user_movie_matrix.loc[similar_users]

    # Find movies our target user has NOT seen yet (rating = 0)
    user_rated = user_movie_matrix.loc[user_id]
    unrated = user_rated[user_rated == 0].index
    # unrated = list of movieIds the user hasn't watched

    # For unrated movies: calculate average score from the 5 similar users
    # If similar users all gave a movie 5 stars → it floats to the top
    avg_scores = similar_ratings[unrated].mean().sort_values(ascending=False).head(n)

    # Convert movieIds back to actual movie titles
    result = movies[movies['movieId'].isin(avg_scores.index)][['movieId', 'title', 'genres']]
    return result

# ─── TEST ─────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    print(recommend_for_user(user_id=1))