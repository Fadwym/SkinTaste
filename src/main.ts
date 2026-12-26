import "./style.css";
import { recommend, REQUIRED_ONBOARDING_RATINGS, type Rating, type SkinCandidate, type SkinFeatures } from "../packages/recommender/src/index";

type CatalogSkin = SkinCandidate & {
  picture: string;
  page: string;
  by: string | null;
  arms: "classic" | "slim";
  license: string | null;
  author: { name: string; url: string } | null;
  tags: string[];
};

let samples: CatalogSkin[] = [];
let ratings: Rating[] = [];
let stage: "onboarding" | "recommendations" = "onboarding";
let saved = new Set<string>();
let notice = "";
let loading = true;
let loadError = "";
let profileStatus = "";
let nextCatalogUrl: string | null = null;
let catalogLoadingMore = false;

const tagGroups: Record<keyof SkinFeatures, string[]> = {
  palette: ["black","white","gray","grey","red","orange","yellow","green","cyan","blue","purple","pink","brown","beige","pastel","dark","light","monochrome"],
  style: ["gothic","fantasy","cute","casual","streetwear","classic","emo","kawaii"," medieval","royal","anime","horror","cyber","vintage","aesthetic","maid","school"],
  hair: ["hair","long-hair","short-hair","ponytail","braids","blonde","brunette","pink-hair","white-hair","black-hair"],
  outfit: ["hoodie","dress","armor","suit","uniform","jacket","coat","shirt","sweater","skirt","pants","robe","cloak","overalls","sailor"],
  details: ["wings","bow","bows","hat","crown","ears","tail","horns","glasses","mask","flower","flowers","accessory","accessories","halo","scarf"]
};

type CatalogApiSkin = {
  id: string; name: string; picture: string; page: string; by: string | null;
  arms: "classic" | "slim"; license: string | null;
  author: { name: string; url: string } | null; tags: string[];
};

function mapCatalogSkin(item: CatalogApiSkin): CatalogSkin {
  return {
    id: item.id,
    name: item.name,
    picture: item.picture,
    page: item.page,
    by: item.by,
    arms: item.arms,
    license: item.license,
    author: item.author,
    tags: item.tags ?? [],
    features: featuresFromTags(item.tags ?? [])
  };
}

function featuresFromTags(tags: string[]): SkinFeatures {
  const result: SkinFeatures = { palette: [], style: [], hair: [], outfit: [], details: [] };
  for (const raw of tags) {
    const tag = raw.toLowerCase().trim().replace(/\s+/g, "-");
    let matched = false;
    for (const group of Object.keys(tagGroups) as (keyof SkinFeatures)[]) {
      if (tagGroups[group].some(word => tag === word || tag.includes(word))) {
        result[group].push(tag);
        matched = true;
        break;
      }
    }
    if (!matched) result.style.push(tag);
  }
  for (const group of Object.keys(result) as (keyof SkinFeatures)[]) {
    result[group] = [...new Set(result[group])];
  }
  return result;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]!);
}

function licenseLabel(license: string | null): string {
  if (!license) return "Source licence not listed";
  return license.toUpperCase().replaceAll("-", " ");
}

function card(skin: CatalogSkin, index: number): string {
  const tags = skin.tags.slice(0, 3);
  const isSaved = saved.has(skin.id);
  const byLine = skin.by ? `<span class="skin-by">by ${escapeHtml(skin.by)}</span>` : "";
  const creditLine = skin.author && ["cc-by","cc-by-3.0","cc-by-sa","cc-by-sa-3.0","cc-by-nc","cc-by-nc-sa"].includes(skin.license ?? "")
    ? `<a class="skin-credit" href="${escapeHtml(skin.author.url)}" target="_blank" rel="noopener">Artist: ${escapeHtml(skin.author.name)}</a>`
    : "";
  return `<article class="skin-card">
    <div class="art-wrap art-${index % 5}">
      <span class="skin-number">${skin.arms === "slim" ? "ALEX / SLIM" : "STEVE / CLASSIC"}</span>
      <img class="skin-art skin-image" src="${escapeHtml(skin.picture)}" alt="Minecraft skin: ${escapeHtml(skin.name)}" loading="lazy" referrerpolicy="no-referrer">
      <button class="save-btn ${isSaved ? "is-saved" : ""}" data-save="${escapeHtml(skin.id)}" aria-label="${isSaved ? "Unsave" : "Save"} ${escapeHtml(skin.name)}">${isSaved ? "♥" : "♡"}</button>
    </div>
    <div class="skin-info">
      <div class="skin-title"><h3>${escapeHtml(skin.name)}</h3><span class="mini-dot"></span></div>
      ${byLine}
      <div class="tag-row">${tags.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}</div>
      <div class="skin-license">${escapeHtml(licenseLabel(skin.license))}</div>
      <a class="source-link" href="${escapeHtml(skin.page)}" target="_blank" rel="noopener">View original skin ↗</a>
      ${creditLine}
      <div class="card-actions">
        <button class="vote vote-no" data-vote="no" data-id="${escapeHtml(skin.id)}"><span>×</span> ${stage === "onboarding" ? "Not my style" : "Less like this"}</button>
        <button class="vote vote-yes" data-vote="yes" data-id="${escapeHtml(skin.id)}"><span>♥</span> ${stage === "onboarding" ? "I like it" : "More like this"}</button>
      </div>
    </div>
  </article>`;
}

function render(): void {
  const app = document.querySelector<HTMLDivElement>("#app")!;
  if (loading) {
    app.innerHTML = '<main class="catalog-state"><div class="state-mark">✳</div><h1>Finding real skins...</h1><p>Loading the skin catalogue.</p></main>';
    return;
  }
  if (loadError && samples.length === 0) {
    app.innerHTML = `<main class="catalog-state"><div class="state-mark">!</div><h1>Catalogue unavailable</h1><p>${escapeHtml(loadError)}</p><button id="retry-catalog" class="retry-button">Try again</button></main>`;
    app.querySelector("#retry-catalog")?.addEventListener("click", () => { void loadCatalog(); });
    return;
  }

  const onboarding = stage === "onboarding";
  const list = onboarding
    ? samples.filter(s => !ratings.some(r => r.skinId === s.id)).slice(0, Math.max(0, 10 - ratings.length))
    : recommend(samples, ratings, 10) as CatalogSkin[];
  const count = ratings.length;
  const percent = Math.min(100, count / REQUIRED_ONBOARDING_RATINGS * 100);
  app.innerHTML = `
    <div class="ambient ambient-one"></div><div class="ambient ambient-two"></div>
    <header class="topbar">
      <a class="brand" href="#"><span class="brand-icon">✳</span><span>skin<span class="brand-light">taste</span></span></a>
      <div class="top-center"><span class="live-dot"></span> YOUR PERSONAL SKIN FINDER</div>
      <div class="top-right"><span class="saved-count">♥ <b>${saved.size}</b></span><span class="profile-avatar">S</span></div>
    </header>
    <main>
      <section class="hero">
        <div class="hero-copy">
          <div class="eyebrow"><span class="eyebrow-line"></span> THE SKIN DISCOVERY CLUB</div>
          <h1>${onboarding ? 'Your next<br><em>minecraft look.</em>' : 'A collection<br><em>picked for you.</em>'}</h1>
          <p>${onboarding ? 'Rate real community-made Minecraft skins. Your choices help us understand the styles you enjoy.' : 'Your first taste profile is in. These real skins are ranked using your choices.'}</p>
          <div class="hero-note"><span>✦</span> Real skins. Your taste. No wrong answers.</div>
        </div>
        <div class="hero-art" aria-hidden="true"><div class="orbit orbit-a"></div><div class="orbit orbit-b"></div><div class="hero-spark spark-a">✦</div><div class="hero-spark spark-b">✧</div><div class="hero-cube"><div class="cube-face cube-front">S</div><div class="cube-face cube-side"></div><div class="cube-face cube-top"></div></div><div class="hero-caption">STYLE IS<br>PERSONAL</div></div>
      </section>
      <section class="discovery-panel">
        <div class="panel-top"><div><span class="section-kicker">${onboarding ? "01 — GETTING TO KNOW YOU" : "02 — YOUR PERSONAL PICKS"}</span><h2>${onboarding ? "Build your taste profile" : "Made from your taste"}</h2></div><div class="step-count"><strong>${count.toString().padStart(2,"0")}</strong><span> / 10<br>RATINGS</span></div></div>
        <div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div>
        <div class="progress-caption"><span>${onboarding ? (count === 0 ? "Start by choosing the styles you like." : "Nice. Your style profile is taking shape.") : "Your first recommendations are ready."}</span><span>${Math.round(percent)}%</span></div>
      </section>
      <section class="profile-import">
        <div class="import-copy"><span class="section-kicker">ADD A REAL PLAYER SKIN</span><h2>Find a Minecraft profile</h2><p>Paste a Java Edition username or a UUID copied from a public profile to load its current skin texture.</p></div>
        <form id="profile-form" class="profile-form">
          <input id="profile-name" name="profile" maxlength="36" autocomplete="off" placeholder="Username or UUID" aria-label="Minecraft username or UUID" required>
          <button type="submit" id="profile-submit">Find skin <span>→</span></button>
        </form>
        <p class="profile-status" role="status">${escapeHtml(profileStatus)}</p>
      </section>
      <section class="collection-heading"><div><span class="section-kicker">THE LINEUP</span><h2>${onboarding ? "Which ones feel like you?" : "Your recommended styles"}</h2></div><span class="result-count">${list.length} REAL SKINS</span></section>
      <section class="grid">${list.map(card).join("")}</section>
      ${list.length === 0 ? '<div class="hint">You have rated all the skins currently in this catalogue.</div>' : ""}
      ${onboarding && count === 0 ? '<div class="hint"><span>↳</span> Tap <b>I like it</b> or <b>Not my style</b> on each skin to teach us your taste.</div>' : ""}
      ${!onboarding ? '<div class="next-step"><div><span class="section-kicker">KEEP EXPLORING</span><h3>Want to refine your taste?</h3><p>Rate another set to make your recommendations more personal.</p></div><button id="restart">Rate another set <span>→</span></button></div>' : ""}
      <div class="catalog-credit">Skin catalogue provided by <a href="https://mosaicary.com/skins" target="_blank" rel="noopener">Mosaicary</a> · Skin creators retain their rights.</div>
      <div class="bottom-line"><span>✳ SKINTASTE</span><span>REAL COMMUNITY SKINS</span></div>
    </main>
    <footer><span>Made for people who love their Minecraft look.</span><span>YOUR STYLE, YOUR RULES.</span></footer>
    <div class="toast ${notice ? "show" : ""}" role="status">${escapeHtml(notice)}</div>`;
  app.querySelector<HTMLFormElement>("#profile-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const input = app.querySelector<HTMLInputElement>("#profile-name");
    const button = app.querySelector<HTMLButtonElement>("#profile-submit");
    const username = input?.value.trim() ?? "";
    if (!username) return;
    if (button) { button.disabled = true; button.textContent = "Looking up…"; }
    void importMinecraftProfile(username);
  });
  app.querySelectorAll<HTMLButtonElement>("[data-vote]").forEach(button => button.addEventListener("click", () => vote(button.dataset.id!, button.dataset.vote === "yes")));
  app.querySelectorAll<HTMLButtonElement>("[data-save]").forEach(button => button.addEventListener("click", () => {
    const id = button.dataset.save!;
    if (saved.has(id)) { saved.delete(id); notice = "Removed from your saved styles"; }
    else { saved.add(id); notice = "Saved to your collection"; }
    render();
  }));
  app.querySelector("#restart")?.addEventListener("click", () => { stage = "onboarding"; ratings = []; notice = ""; render(); });
  app.dataset.ready = "true";
}


async function importMinecraftProfile(identifier: string): Promise<void> {
  profileStatus = "Looking up the Minecraft profile…";
  render();
  try {
    const compactUuid = identifier.replace(/-/g, "").trim();
    const isUuid = /^[0-9a-fA-F]{32}$/.test(compactUuid);
    let profile: { id?: string; name?: string };
    if (isUuid) {
      profile = { id: compactUuid.toLowerCase(), name: "Player " + compactUuid.slice(0, 8) };
    } else {
      if (!/^[A-Za-z0-9_]{3,16}$/.test(identifier)) throw new Error("Enter a valid Java username or a 32-character UUID.");
      const lookup = await fetch("https://api.minecraftservices.com/minecraft/profile/lookup/name/" + encodeURIComponent(identifier), {
        headers: { Accept: "application/json" }
      });
      if (lookup.status === 404) throw new Error("That Minecraft username was not found.");
      if (!lookup.ok) throw new Error("Minecraft profile lookup returned HTTP " + lookup.status + ".");
      profile = await lookup.json() as { id?: string; name?: string };
    }
    if (!profile.id) throw new Error("Minecraft returned an incomplete profile.");

    const sessionUrl = "https://sessionserver.mojang.com/session/minecraft/profile/" + profile.id;
    const session = await fetch(sessionUrl, { headers: { Accept: "application/json" } });
    if (!session.ok) throw new Error("Skin texture lookup returned HTTP " + session.status + ".");
    const data = await session.json() as { properties?: Array<{ name?: string; value?: string }> };
    const encoded = data.properties?.find(property => property.name === "textures")?.value;
    if (!encoded) throw new Error("This profile does not currently have a public custom skin.");
    const decoded = JSON.parse(atob(encoded)) as {
      textures?: { SKIN?: { url?: string; metadata?: { model?: string } } };
    };
    const texture = decoded.textures?.SKIN;
    if (!texture?.url || !/^https?:\/\/textures\.minecraft\.net\/texture\//.test(texture.url)) {
      throw new Error("Minecraft returned an unsupported skin texture URL.");
    }
    const displayName = profile.name ?? ("Player " + profile.id.slice(0, 8));
    const skin: CatalogSkin = {
      id: "mojang:" + profile.id,
      name: displayName + "'s skin",
      picture: texture.url.replace("http://", "https://"),
      page: sessionUrl,
      by: profile.name ?? null,
      arms: texture.metadata?.model === "slim" ? "slim" : "classic",
      license: null,
      author: null,
      tags: [],
      features: { palette: [], style: [], hair: [], outfit: [], details: [] }
    };
    samples = [skin, ...samples.filter(item => item.id !== skin.id)];
    ratings = ratings.filter(rating => rating.skinId !== skin.id);
    profileStatus = "Loaded " + skin.name + " (" + (skin.arms === "slim" ? "Slim" : "Classic") + "). It's now at the front of your lineup.";
    notice = "Minecraft skin added to your lineup";
  } catch (error) {
    profileStatus = error instanceof Error ? error.message : "Could not load that Minecraft skin.";
  }
  render();
}

function vote(id: string, liked: boolean): void {
  ratings = ratings.filter(r => r.skinId !== id);
  ratings.push({ skinId: id, liked });
  notice = liked ? "Added to your style profile" : "Preference updated";
  if (stage === "onboarding" && ratings.length >= REQUIRED_ONBOARDING_RATINGS) stage = "recommendations";
  render();
  void maybeLoadMoreCatalog();
}

async function maybeLoadMoreCatalog(): Promise<void> {
  if (catalogLoadingMore || !nextCatalogUrl) return;
  const remaining = samples.filter(skin => !ratings.some(rating => rating.skinId === skin.id)).length;
  if (remaining <= 12) await loadMoreCatalog();
}

async function loadMoreCatalog(): Promise<void> {
  if (catalogLoadingMore || !nextCatalogUrl) return;
  catalogLoadingMore = true;
  profileStatus = "Finding more skins for your catalogue…";
  render();
  try {
    const nextUrl = new URL(nextCatalogUrl);
    if (nextUrl.origin !== "https://mosaicary.com" || !nextUrl.pathname.startsWith("/api/skins")) {
      throw new Error("The catalogue returned an invalid next-page address.");
    }
    const response = await fetch(nextUrl.toString(), {
      headers: { Accept: "application/json" }
    });
    if (!response.ok) throw new Error("Catalogue page request failed (" + response.status + ").");
    const page = await response.json() as { skins?: CatalogApiSkin[]; next?: string | null };
    if (!Array.isArray(page.skins)) throw new Error("The catalogue returned an unexpected page.");
    const known = new Set(samples.map(skin => skin.id));
    const additions = page.skins.map(mapCatalogSkin).filter(skin => !known.has(skin.id));
    samples = [...samples, ...additions];
    nextCatalogUrl = typeof page.next === "string" ? page.next : null;
    profileStatus = additions.length
      ? additions.length + " more real skins added. Keep rating to refine your picks."
      : nextCatalogUrl ? "Looking for more skins…" : "You've reached the end of the current catalogue.";
  } catch (error) {
    profileStatus = error instanceof Error ? error.message : "Could not load the next catalogue page.";
  } finally {
    catalogLoadingMore = false;
    render();
  }
}

async function loadCatalog(): Promise<void> {
  loading = true;
  loadError = "";
  render();
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}catalog/skins.json?version=1`, { cache: "no-store" });
    if (!response.ok) throw new Error(`Catalogue request failed (${response.status}).`);
    const data = await response.json() as { skins?: CatalogApiSkin[]; next?: string | null };
    if (!Array.isArray(data.skins) || data.skins.length < 10) throw new Error("The catalogue returned fewer than 10 skins. Please try again later.");
    samples = data.skins.map(mapCatalogSkin);
    nextCatalogUrl = typeof data.next === "string" ? data.next : null;
  } catch (error) {
    loadError = error instanceof Error ? error.message : "Something went wrong while loading skins.";
  } finally {
    loading = false;
    render();
  }
}

void loadCatalog();
