import "./style.css";
import { recommend, REQUIRED_ONBOARDING_RATINGS, type Rating, type SkinCandidate, type SkinFeatures } from "../packages/recommender/src/index";

type CatalogSkin = SkinCandidate & {
  picture: string;
  page: string;
  by: string | null;
  arms: "classic" | "slim" | "unknown";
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
let searchStatus = "";
let lastSkinSearchAt = 0;
let searchBusy = false;

const tagGroups: Record<keyof SkinFeatures, string[]> = {
  palette: ["black","white","gray","grey","red","orange","yellow","green","cyan","blue","purple","pink","brown","beige","pastel","dark","light","monochrome"],
  style: ["gothic","fantasy","cute","casual","streetwear","classic","emo","kawaii"," medieval","royal","anime","horror","cyber","vintage","aesthetic","maid","school"],
  hair: ["hair","long-hair","short-hair","ponytail","braids","blonde","brunette","pink-hair","white-hair","black-hair"],
  outfit: ["hoodie","dress","armor","suit","uniform","jacket","coat","shirt","sweater","skirt","pants","robe","cloak","overalls","sailor"],
  details: ["wings","bow","bows","hat","crown","ears","tail","horns","glasses","mask","flower","flowers","accessory","accessories","halo","scarf"]
};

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
      <span class="skin-number">${skin.arms === "slim" ? "ALEX / SLIM" : skin.arms === "classic" ? "STEVE / CLASSIC" : "MODEL UNKNOWN"}</span>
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
        <div class="import-copy"><span class="section-kicker">ADD REAL SKINS FROM NAMEMC</span><h2>Import a NameMC skin</h2><p>Browse NameMC, then import a skin page, a player profile, a Minecraft username, a UUID, or a direct skin PNG. Your picks stay saved on this device.</p></div>
        <form id="profile-form" class="profile-form">
          <input id="profile-name" name="profile" maxlength="500" autocomplete="off" placeholder="NameMC link, Minecraft username, or UUID" aria-label="NameMC link, Minecraft username, or UUID" required>
          <button type="submit" id="profile-submit">Import skin <span>→</span></button>
        </form>
        <p class="profile-status" role="status">${escapeHtml(profileStatus)}</p><a class="namemc-browse" href="https://namemc.com/minecraft-skins" target="_blank" rel="noopener">Browse the NameMC skin catalogue ↗</a>
      </section>
      <section class="skin-search-panel">
        <div class="import-copy"><span class="section-kicker">LIVE SKIN DISCOVERY</span><h2>Search the skin library</h2><p>Search real Minecraft skins by style or theme. Results are fetched when you search, not copied into a giant catalogue.</p></div>
        <form id="skin-search-form" class="profile-form">
          <input id="skin-search-query" name="query" maxlength="80" autocomplete="off" placeholder="Try: anime, fantasy, hoodie…" aria-label="Search skin styles" required>
          <button type="submit" id="skin-search-submit">Search <span>→</span></button>
        </form>
        <p class="search-status" role="status">${escapeHtml(searchStatus)}</p>
      </section>
      <section class="collection-heading"><div><span class="section-kicker">THE LINEUP</span><h2>${onboarding ? "Which ones feel like you?" : "Your recommended styles"}</h2></div><span class="result-count">${list.length} REAL SKINS</span></section>
      <section class="grid">${list.map(card).join("")}</section>
      ${list.length === 0 ? (samples.length === 0 ? '<div class="hint">No starter skins are bundled yet. Search the live skin library above, or import a NameMC skin/profile or Minecraft username.</div>' : '<div class="hint">You have rated all the skins currently in this catalogue.</div>') : ""}
      ${onboarding && count === 0 && samples.length > 0 ? '<div class="hint"><span>↳</span> Tap <b>I like it</b> or <b>Not my style</b> on each skin to teach us your taste.</div>' : ""}
      ${!onboarding ? '<div class="next-step"><div><span class="section-kicker">KEEP EXPLORING</span><h3>Want to refine your taste?</h3><p>Rate another set to make your recommendations more personal.</p></div><button id="restart">Rate another set <span>→</span></button></div>' : ""}
      <div class="catalog-credit">Discovery: <a href="https://namemc.com/minecraft-skins" target="_blank" rel="noopener">NameMC</a> and <a href="https://nuc.de.majic.rs/megaskins/" target="_blank" rel="noopener">MegaSkins public search</a> · Skin creators retain their rights.</div>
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
  app.querySelector<HTMLFormElement>("#skin-search-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const input = app.querySelector<HTMLInputElement>("#skin-search-query");
    const query = input?.value.trim() ?? "";
    if (query) void searchSkinLibrary(query);
  });
  app.querySelectorAll<HTMLButtonElement>("[data-vote]").forEach(button => button.addEventListener("click", () => vote(button.dataset.id!, button.dataset.vote === "yes")));
  app.querySelectorAll<HTMLButtonElement>("[data-save]").forEach(button => button.addEventListener("click", () => {
    const id = button.dataset.save!;
    if (saved.has(id)) { saved.delete(id); notice = "Removed from your saved styles"; }
    else { saved.add(id); notice = "Saved to your collection"; }
    try { localStorage.setItem("skintaste-saved", JSON.stringify([...saved])); } catch { /* storage may be unavailable */ }
    render();
  }));
  app.querySelector("#restart")?.addEventListener("click", () => { stage = "onboarding"; ratings = []; try { localStorage.setItem("skintaste-ratings", "[]"); } catch { /* storage may be unavailable */ } notice = ""; render(); });
  app.dataset.ready = "true";
}


function inspectSkinTexture(url: string): Promise<{ tags: string[]; features: SkinFeatures }> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      if (image.naturalWidth !== 64 || (image.naturalHeight !== 64 && image.naturalHeight !== 32)) {
        reject(new Error("That link did not return a standard Minecraft skin PNG (64×64 or 64×32)."));
        return;
      }
      const palette = new Set<string>();
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 64;
        canvas.height = 64;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) throw new Error("Canvas unavailable");
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, 64, image.naturalHeight).data;
        const counts = new Map<string, number>();
        for (let i = 0; i < pixels.length; i += 16) {
          const alpha = pixels[i + 3];
          if (alpha < 100) continue;
          const red = pixels[i], green = pixels[i + 1], blue = pixels[i + 2];
          const high = Math.max(red, green, blue), low = Math.min(red, green, blue);
          const light = (red + green + blue) / 3;
          let label = "";
          if (high - low < 24) label = light < 55 ? "black" : light > 220 ? "white" : "gray";
          else if (red >= green && red >= blue) label = green > blue * 1.2 ? "orange" : "red";
          else if (green >= red && green >= blue) label = blue > red * 1.2 ? "cyan" : "green";
          else label = red > green * 1.25 ? "purple" : "blue";
          if (light < 65) label = "dark";
          if (light > 205) label = "light";
          counts.set(label, (counts.get(label) ?? 0) + 1);
        }
        [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).forEach(([label]) => palette.add(label));
      } catch {
        // Some image hosts do not grant canvas access; the original PNG still displays normally.
      }
      const paletteTags = [...palette];
      resolve({
        tags: paletteTags,
        features: { palette: paletteTags, style: [], hair: [], outfit: [], details: [] }
      });
    };
    image.onerror = () => reject(new Error("Could not load that NameMC PNG. Check the link and try again."));
    image.src = url;
  });
}

async function importMinecraftProfile(identifier: string): Promise<void> {
  profileStatus = "Resolving the Minecraft skin…";
  render();
  try {
    const input = identifier.trim();
    let username = "";
    let skinHash = "";
    let compactUuid = "";

    try {
      const parsed = new URL(input);
      const host = parsed.hostname.toLowerCase();
      if (host === "s.namemc.com") {
        skinHash = parsed.pathname.match(/^\/i\/([a-f0-9]{16,64})\.png$/i)?.[1]?.toLowerCase() ?? "";
      } else if (host === "namemc.com" || host === "www.namemc.com") {
        const skinPage = parsed.pathname.match(/^\/skin\/([a-f0-9]{16,64})\/?$/i);
        const profilePage = parsed.pathname.match(/^\/profile\/([a-z0-9_]{1,16})\/?$/i);
        skinHash = skinPage?.[1]?.toLowerCase() ?? "";
        username = profilePage?.[1] ?? "";
      } else {
        throw new Error("Use a NameMC skin/profile link, Minecraft username, UUID, or NameMC PNG link.");
      }
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("Use a NameMC")) throw error;
      // Plain usernames and UUIDs are accepted below.
    }

    if (skinHash) {
      const picture = "https://s.namemc.com/i/" + skinHash + ".png";
      profileStatus = "Checking the original NameMC skin texture…";
      render();
      const visual = await inspectSkinTexture(picture);
      const skin: CatalogSkin = {
        id: "namemc:" + skinHash,
        name: "NameMC skin " + skinHash.slice(0, 8),
        picture,
        page: "https://namemc.com/skin/" + skinHash,
        by: null,
        arms: "classic",
        license: null,
        author: null,
        tags: visual.tags,
        features: visual.features
      };
      addImportedSkin(skin);
      profileStatus = "Imported the original NameMC skin texture. It is saved in this browser.";
      notice = "NameMC skin added to your lineup";
      render();
      return;
    }

    if (!username) {
      const compact = input.replace(/-/g, "");
      if (/^[0-9a-fA-F]{32}$/.test(compact)) compactUuid = compact.toLowerCase();
      else if (/^[a-zA-Z0-9_]{1,16}$/.test(input)) username = input;
      else throw new Error("That does not look like a Minecraft username, UUID, or supported NameMC link.");
    }

    if (username) {
      profileStatus = "Finding " + username + " on Minecraft…";
      render();
      const lookup = await fetch("https://api.minecraftservices.com/minecraft/profile/lookup/name/" + encodeURIComponent(username), {
        headers: { Accept: "application/json" }
      });
      if (!lookup.ok) throw new Error(lookup.status === 404 ? "Minecraft username not found. Check the spelling." : "Minecraft username lookup returned HTTP " + lookup.status + ".");
      const found = await lookup.json() as { id?: string; name?: string };
      if (!found.id || !/^[0-9a-f]{32}$/i.test(found.id)) throw new Error("Minecraft did not return a valid profile UUID.");
      compactUuid = found.id.toLowerCase();
    }

    profileStatus = "Loading the player's current skin…";
    render();
    const session = await fetch("https://sessionserver.mojang.com/session/minecraft/profile/" + compactUuid, {
      headers: { Accept: "application/json" }
    });
    if (!session.ok) throw new Error("Skin texture lookup returned HTTP " + session.status + ".");
    const data = await session.json() as { name?: string; properties?: Array<{ name?: string; value?: string }> };
    const encoded = data.properties?.find(property => property.name === "textures")?.value;
    if (!encoded) throw new Error("This profile does not currently have a public custom skin.");
    const decoded = JSON.parse(atob(encoded)) as {
      textures?: { SKIN?: { url?: string; metadata?: { model?: string } } };
    };
    const texture = decoded.textures?.SKIN;
    if (!texture?.url || !/^https?:\/\/textures\.minecraft\.net\/texture\//.test(texture.url)) {
      throw new Error("Minecraft returned an unsupported skin texture URL.");
    }
    const displayName = data.name ?? username ?? ("Player " + compactUuid.slice(0, 8));
    let visual: { tags: string[]; features: SkinFeatures } = {
      tags: [], features: { palette: [], style: [], hair: [], outfit: [], details: [] }
    };
    try { visual = await inspectSkinTexture(texture.url.replace("http://", "https://")); } catch { /* Keep the skin if texture analysis is blocked by CORS. */ }
    const skin: CatalogSkin = {
      id: "mojang:" + compactUuid,
      name: displayName + "'s skin",
      picture: texture.url.replace("http://", "https://"),
      page: "https://namemc.com/profile/" + encodeURIComponent(displayName),
      by: displayName,
      arms: texture.metadata?.model === "slim" ? "slim" : "classic",
      license: null,
      author: null,
      tags: visual.tags,
      features: visual.features
    };
    addImportedSkin(skin);
    profileStatus = "Loaded " + skin.name + " (" + (skin.arms === "slim" ? "Slim" : "Classic") + "). Saved in this browser.";
    notice = "Minecraft skin added to your lineup";
  } catch (error) {
    profileStatus = error instanceof Error ? error.message : "Could not load that Minecraft skin.";
  }
  render();
}

function addImportedSkin(skin: CatalogSkin): void {
  samples = [skin, ...samples.filter(item => item.id !== skin.id)];
  ratings = ratings.filter(rating => rating.skinId !== skin.id);
  try {
    localStorage.setItem("skintaste-namemc-imports", JSON.stringify(samples.filter(item => item.id.startsWith("namemc:") || item.id.startsWith("mojang:"))));
    localStorage.setItem("skintaste-ratings", JSON.stringify(ratings));
  } catch { /* browser storage may be unavailable */ }
}

async function searchSkinLibrary(query: string): Promise<void> {
  const now = Date.now();
  const wait = 6000 - (now - lastSkinSearchAt);
  if (searchBusy) return;
  if (wait > 0) {
    searchStatus = "The public skin search is limited to 10 requests per minute. Try again in " + Math.ceil(wait / 1000) + " seconds.";
    render();
    return;
  }
  searchBusy = true;
  lastSkinSearchAt = now;
  searchStatus = "Searching the public skin library…";
  render();
  try {
    const endpoint = "https://nuc.de.majic.rs/api/megaskins/skin/search?query=" + encodeURIComponent(query);
    const response = await fetch(endpoint, { headers: { Accept: "application/json" } });
    if (response.status === 429) throw new Error("The skin library search limit was reached. Wait a minute and try again.");
    if (!response.ok) throw new Error("Skin library search returned HTTP " + response.status + ".");
    const hashes = await response.json() as unknown;
    if (!Array.isArray(hashes) || !hashes.every(item => typeof item === "string")) {
      throw new Error("The skin library returned an unexpected result.");
    }
    const found: CatalogSkin[] = hashes.slice(0, 10).map((hash, index): CatalogSkin | null => {
      const safeHash = hash.trim();
      if (!/^[a-f0-9]{32,128}$/i.test(safeHash)) return null;
      const tags = [query.toLowerCase()];
      return {
        id: "megaskins:" + safeHash,
        name: query + " skin " + (index + 1),
        picture: "https://nuc.de.majic.rs/api/megaskins/skin/image?hash=" + encodeURIComponent(safeHash),
        page: "https://nuc.de.majic.rs/megaskins/skin/" + encodeURIComponent(safeHash),
        by: null,
        arms: "unknown" as const,
        license: null,
        author: null,
        tags,
        features: featuresFromTags(tags)
      };
    }).filter((skin): skin is CatalogSkin => skin !== null);
    if (found.length === 0) {
      searchStatus = "No matching skins were returned. Try a broader style or theme.";
    } else {
      const existing = new Set(samples.map(skin => skin.id));
      const added = found.filter(skin => !existing.has(skin.id));
      samples = [...added, ...samples];
      try {
        const previous = JSON.parse(localStorage.getItem("skintaste-namemc-imports") ?? "[]") as CatalogSkin[];
        const combined = [...found, ...(Array.isArray(previous) ? previous : [])];
        const unique = [...new Map(combined.map(skin => [skin.id, skin])).values()];
        localStorage.setItem("skintaste-namemc-imports", JSON.stringify(unique));
      } catch { /* local storage may be unavailable */ }
      searchStatus = "Found " + found.length + " real skins for “" + query + "”. Added " + added.length + " new skins to your lineup.";
      notice = "Skin library results added";
    }
  } catch (error) {
    searchStatus = error instanceof Error ? error.message : "Could not search the skin library.";
  } finally {
    searchBusy = false;
    render();
  }
}

function vote(id: string, liked: boolean): void {
  ratings = ratings.filter(r => r.skinId !== id);
  ratings.push({ skinId: id, liked });
  try { localStorage.setItem("skintaste-ratings", JSON.stringify(ratings)); } catch { /* storage may be unavailable */ }
  notice = liked ? "Added to your style profile" : "Preference updated";
  if (stage === "onboarding" && ratings.length >= REQUIRED_ONBOARDING_RATINGS) stage = "recommendations";
  render();
}

async function loadCatalog(): Promise<void> {
  loading = true;
  loadError = "";
  render();
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}catalog/skins.json?version=1`, { cache: "no-store" });
    if (!response.ok) throw new Error(`Catalogue request failed (${response.status}).`);
    const data = await response.json() as { skins?: CatalogSkin[] };
    if (!Array.isArray(data.skins)) throw new Error("The NameMC starter catalogue has an invalid format.");
    let imported: CatalogSkin[] = [];
    try {
      const stored = JSON.parse(localStorage.getItem("skintaste-namemc-imports") ?? "[]") as CatalogSkin[];
      if (Array.isArray(stored)) imported = stored.filter(item => item && typeof item.id === "string" && (item.id.startsWith("namemc:") || item.id.startsWith("mojang:") || item.id.startsWith("megaskins:")) && typeof item.picture === "string");
      const storedRatings = JSON.parse(localStorage.getItem("skintaste-ratings") ?? "[]") as Rating[];
      if (Array.isArray(storedRatings)) ratings = storedRatings.filter(item => item && typeof item.skinId === "string" && typeof item.liked === "boolean");
      if (ratings.length >= REQUIRED_ONBOARDING_RATINGS) stage = "recommendations";
      const storedSaved = JSON.parse(localStorage.getItem("skintaste-saved") ?? "[]") as string[];
      if (Array.isArray(storedSaved)) saved = new Set(storedSaved.filter(item => typeof item === "string"));
    } catch { /* ignore invalid local preferences */ }
    samples = [...imported, ...data.skins.filter(item => !imported.some(savedSkin => savedSkin.id === item.id))];
  } catch (error) {
    loadError = error instanceof Error ? error.message : "Something went wrong while loading skins.";
  } finally {
    loading = false;
    render();
  }
}

void loadCatalog();
