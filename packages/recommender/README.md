# Preference engine

The recommender converts explicit likes/dislikes into a small preference profile over interpretable skin features. It is intentionally transparent and deterministic at this stage.

## Feature vocabulary

- palette: dark, pastel, vivid, neutral, earthy
- style: gothic, cute, fantasy, casual, streetwear, classic
- hair: short, long, layered, none
- outfit: dress, hoodie, uniform, armor, casual
- details: bows, hats, horns, wings, accessories

The initial implementation uses weighted feature votes with smoothing. Ten ratings unlock the first personalized batch. It is a baseline, not a trained machine-learning model.
