# Architecture

## Planned components

- Web client: gallery, 3D skin viewer, ten-rating onboarding, recommendations and downloads.
- API: authentication, ratings, candidate selection, skin metadata and generation jobs.
- Recommender package: pure shared logic consumed by web API and Discord bot.
- PostgreSQL: accounts, skins, source licenses, features, ratings and recommendation batches.
- Worker: dataset ingestion, image validation, feature extraction and generation.

## Recommendation loop

1. Show ten varied starter skins.
2. Store one explicit like/dislike per skin and account.
3. Build a preference vector from interpretable features.
4. Score eligible candidates, with diversity so the batch is not ten near-identical skins.
5. Present ten recommendations and update the profile after each rating.

## Discord

Discord OAuth identifies the same account used on the website. A future bot should call the same API and recommender package; it must not maintain a separate preference database.
