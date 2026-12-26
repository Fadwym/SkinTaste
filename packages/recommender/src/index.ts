/**
 * SkinTaste recommendation brain — v1.
 *
 * This is an explainable preference-learning system, not a generative AI model.
 * It learns from explicit likes/dislikes and ranks unseen skins by their features.
 * Image feature extraction and model training can be added behind this interface.
 */

export const FEATURE_GROUPS = ["palette", "style", "hair", "outfit", "details"] as const;
export type FeatureGroup = (typeof FEATURE_GROUPS)[number];

export type SkinFeatures = Record<FeatureGroup, string[]>;

export type SkinCandidate = {
  id: string;
  name: string;
  features: SkinFeatures;
};

export type Rating = { skinId: string; liked: boolean };

export type PreferenceProfile = {
  groups: Record<FeatureGroup, Record<string, number>>;
  ratingsUsed: number;
};

const GROUP_WEIGHTS: Record<FeatureGroup, number> = {
  palette: 1.15,
  style: 1.4,
  hair: 0.9,
  outfit: 1.2,
  details: 0.8,
};

const EMPTY_GROUPS = (): PreferenceProfile["groups"] => ({
  palette: {},
  style: {},
  hair: {},
  outfit: {},
  details: {},
});

/** Build a taste profile with per-category evidence, not one mixed feature bag. */
export function buildPreferenceProfile(
  candidates: SkinCandidate[],
  ratings: Rating[],
): PreferenceProfile {
  const byId = new Map(candidates.map((skin) => [skin.id, skin]));
  const groups = EMPTY_GROUPS();
  let ratingsUsed = 0;

  for (const rating of ratings) {
    const skin = byId.get(rating.skinId);
    if (!skin) continue;
    ratingsUsed += 1;
    const vote = rating.liked ? 1 : -1;

    for (const group of FEATURE_GROUPS) {
      // Divide each vote across the features in that category so skins with
      // more tags do not automatically have more influence.
      const features = [...new Set(skin.features[group])];
      if (!features.length) continue;
      const contribution = vote / features.length;
      for (const feature of features) {
        groups[group][feature] = (groups[group][feature] ?? 0) + contribution;
      }
    }
  }

  return { groups, ratingsUsed };
}

/** Return a score where positive means closer to the user's stated taste. */
export function scoreCandidate(
  skin: SkinCandidate,
  profile: PreferenceProfile | Record<string, number>,
): number {
  // Narrow the grouped profile explicitly; the legacy format is a flat map.
  const groupedProfile = profile as PreferenceProfile;
  if (
    typeof groupedProfile.ratingsUsed === "number" &&
    groupedProfile.groups !== null &&
    typeof groupedProfile.groups === "object"
  ) {
    let score = 0;
    for (const group of FEATURE_GROUPS) {
      const features = [...new Set(skin.features[group])];
      if (!features.length) continue;
      const evidence = features.reduce(
        (sum, feature) => sum + (groupedProfile.groups[group][feature] ?? 0),
        0,
      ) / features.length;
      score += evidence * GROUP_WEIGHTS[group];
    }
    return score;
  }

  const flatProfile = profile as Record<string, number>;
  return FEATURE_GROUPS.reduce(
    (sum, group) =>
      sum + skin.features[group].reduce((value, feature) => value + (flatProfile[feature] ?? 0), 0),
    0,
  );
}

function similarity(a: SkinCandidate, b: SkinCandidate): number {
  let total = 0;
  let compared = 0;
  for (const group of FEATURE_GROUPS) {
    const left = new Set(a.features[group]);
    const right = new Set(b.features[group]);
    const union = new Set([...left, ...right]);
    if (!union.size) continue;
    const intersection = [...left].filter((item) => right.has(item)).length;
    total += intersection / union.size;
    compared += 1;
  }
  return compared ? total / compared : 0;
}

/**
 * Rank unseen skins, then greedily add variety so one recommendation batch
 * does not become ten almost-identical skins.
 */
export function recommend(
  candidates: SkinCandidate[],
  ratings: Rating[],
  limit = 10,
): SkinCandidate[] {
  if (limit <= 0) return [];

  const rated = new Set(ratings.map((rating) => rating.skinId));
  const profile = buildPreferenceProfile(candidates, ratings);
  const ranked = candidates
    .filter((skin) => !rated.has(skin.id))
    .map((skin) => ({ skin, score: scoreCandidate(skin, profile) }))
    .sort((a, b) => b.score - a.score || a.skin.id.localeCompare(b.skin.id));

  const selected: SkinCandidate[] = [];
  const remaining = [...ranked];

  while (remaining.length && selected.length < limit) {
    let bestIndex = 0;
    let bestAdjusted = Number.NEGATIVE_INFINITY;

    for (let index = 0; index < remaining.length; index += 1) {
      const candidate = remaining[index];
      const redundancy = selected.length
        ? Math.max(...selected.map((chosen) => similarity(candidate.skin, chosen)))
        : 0;
      const adjusted = candidate.score - redundancy * 0.35;
      if (
        adjusted > bestAdjusted ||
        (adjusted === bestAdjusted &&
          candidate.skin.id.localeCompare(remaining[bestIndex].skin.id) < 0)
      ) {
        bestAdjusted = adjusted;
        bestIndex = index;
      }
    }

    selected.push(remaining.splice(bestIndex, 1)[0].skin);
  }

  return selected;
}

export const REQUIRED_ONBOARDING_RATINGS = 10;
