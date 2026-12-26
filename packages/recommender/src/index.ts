export type SkinFeatures = {
  palette: string[];
  style: string[];
  hair: string[];
  outfit: string[];
  details: string[];
};

export type SkinCandidate = {
  id: string;
  name: string;
  features: SkinFeatures;
};

export type Rating = { skinId: string; liked: boolean };

const GROUPS: (keyof SkinFeatures)[] = ["palette", "style", "hair", "outfit", "details"];

export function buildPreferenceProfile(
  candidates: SkinCandidate[],
  ratings: Rating[],
): Record<string, number> {
  const byId = new Map(candidates.map((skin) => [skin.id, skin]));
  const scores: Record<string, number> = {};
  for (const rating of ratings) {
    const skin = byId.get(rating.skinId);
    if (!skin) continue;
    const vote = rating.liked ? 1 : -1;
    for (const group of GROUPS) {
      for (const feature of skin.features[group]) {
        scores[feature] = (scores[feature] ?? 0) + vote;
      }
    }
  }
  return scores;
}

export function scoreCandidate(
  skin: SkinCandidate,
  profile: Record<string, number>,
): number {
  let score = 0;
  for (const group of GROUPS) {
    for (const feature of skin.features[group]) {
      score += profile[feature] ?? 0;
    }
  }
  return score;
}

export function recommend(
  candidates: SkinCandidate[],
  ratings: Rating[],
  limit = 10,
): SkinCandidate[] {
  const rated = new Set(ratings.map((rating) => rating.skinId));
  const profile = buildPreferenceProfile(candidates, ratings);
  return candidates
    .filter((skin) => !rated.has(skin.id))
    .map((skin) => ({ skin, score: scoreCandidate(skin, profile) }))
    .sort((a, b) => b.score - a.score || a.skin.id.localeCompare(b.skin.id))
    .slice(0, limit)
    .map(({ skin }) => skin);
}

export const REQUIRED_ONBOARDING_RATINGS = 10;
