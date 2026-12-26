import "./style.css";
import { recommend, REQUIRED_ONBOARDING_RATINGS, type Rating, type SkinCandidate } from "../packages/recommender/src/index";

const samples: SkinCandidate[] = [
  { id: "01", name: "Midnight Bloom", features: { palette: ["dark", "purple"], style: ["gothic", "fantasy"], hair: ["long", "layered"], outfit: ["dress"], details: ["bows"] } },
  { id: "02", name: "Cloudberry", features: { palette: ["pastel", "pink"], style: ["cute"], hair: ["long"], outfit: ["casual"], details: ["bows"] } },
  { id: "03", name: "Moss Wanderer", features: { palette: ["earthy", "green"], style: ["fantasy"], hair: ["short"], outfit: ["armor"], details: ["hat"] } },
  { id: "04", name: "Neon Static", features: { palette: ["vivid", "blue"], style: ["streetwear"], hair: ["short"], outfit: ["hoodie"], details: ["accessories"] } },
  { id: "05", name: "Rosewater", features: { palette: ["pastel", "pink"], style: ["cute", "classic"], hair: ["layered"], outfit: ["dress"], details: ["hat"] } },
  { id: "06", name: "Ashen Knight", features: { palette: ["dark", "neutral"], style: ["fantasy"], hair: ["none"], outfit: ["armor"], details: ["wings"] } },
  { id: "07", name: "Sunday", features: { palette: ["neutral", "earthy"], style: ["casual"], hair: ["short"], outfit: ["casual"], details: [] } },
  { id: "08", name: "Velvet Static", features: { palette: ["dark", "purple"], style: ["gothic", "streetwear"], hair: ["long"], outfit: ["hoodie"], details: ["accessories"] } },
  { id: "09", name: "Starling", features: { palette: ["pastel", "blue"], style: ["fantasy", "cute"], hair: ["long"], outfit: ["uniform"], details: ["wings"] } },
  { id: "10", name: "Crimson Arcade", features: { palette: ["vivid", "red"], style: ["streetwear"], hair: ["layered"], outfit: ["hoodie"], details: ["hat"] } },
  { id: "11", name: "Lavender Ghost", features: { palette: ["pastel", "purple"], style: ["gothic"], hair: ["long", "layered"], outfit: ["dress"], details: ["wings"] } },
  { id: "12", name: "Fern", features: { palette: ["earthy", "green"], style: ["casual", "classic"], hair: ["short"], outfit: ["uniform"], details: ["hat"] } },
  { id: "13", name: "Porcelain", features: { palette: ["neutral", "pastel"], style: ["classic", "cute"], hair: ["layered"], outfit: ["dress"], details: ["bows"] } },
  { id: "14", name: "Blue Hour", features: { palette: ["dark", "blue"], style: ["gothic", "fantasy"], hair: ["long"], outfit: ["armor"], details: ["wings"] } },
  { id: "15", name: "Pixel Rebel", features: { palette: ["vivid", "green"], style: ["streetwear"], hair: ["short"], outfit: ["hoodie"], details: ["accessories"] } },
  { id: "16", name: "Honey Tea", features: { palette: ["earthy", "pastel"], style: ["cute", "casual"], hair: ["long"], outfit: ["casual"], details: ["bows"] } },
  { id: "17", name: "Night Parade", features: { palette: ["dark", "red"], style: ["gothic"], hair: ["layered"], outfit: ["uniform"], details: ["hat"] } },
  { id: "18", name: "Skybound", features: { palette: ["pastel", "blue"], style: ["fantasy"], hair: ["long"], outfit: ["dress"], details: ["wings", "bows"] } },
  { id: "19", name: "Mono", features: { palette: ["neutral", "dark"], style: ["classic", "streetwear"], hair: ["short"], outfit: ["hoodie"], details: [] } },
  { id: "20", name: "Sunroom", features: { palette: ["vivid", "yellow"], style: ["cute", "casual"], hair: ["layered"], outfit: ["uniform"], details: ["hat"] } }
];

let ratings: Rating[] = [];
let stage: "onboarding" | "recommendations" = "onboarding";
let saved = new Set<string>();
let notice = "";

const palette: Record<string, string[]> = {
  dark: ["#30253d", "#8d6ca8", "#d4b5e7"], pastel: ["#d99fbd", "#b8a9df", "#fff0df"],
  vivid: ["#c44f70", "#5594bd", "#f0ca6c"], earthy: ["#4c765e", "#b18c60", "#e0c99b"],
  neutral: ["#535466", "#a9a8b7", "#e6dce0"], purple: ["#49345f", "#9b71bd", "#e4c4ef"],
  pink: ["#bd668f", "#e9a8c8", "#ffe0e8"], green: ["#426c56", "#8eaf7d", "#d7d9a8"],
  blue: ["#344f83", "#759acb", "#d1e4f8"], red: ["#7e3046", "#c45c66", "#f1b1a1"],
  yellow: ["#8b7035", "#d5b75e", "#f5e1a1"]
};

function art(skin: SkinCandidate): string {
  const c = palette[skin.features.palette[0]] ?? palette.dark;
  const long = skin.features.hair.includes("long");
  const wings = skin.features.details.includes("wings");
  const bows = skin.features.details.includes("bows");
  return `<svg class="skin-art" viewBox="0 0 128 160" aria-hidden="true" shape-rendering="crispEdges">
    ${wings ? `<path d="M37 73 9 39 31 51 20 20 48 52 M91 73 119 39 97 51 108 20 80 52" fill="${c[2]}" opacity=".85"/>` : ""}
    <path d="${long ? "M36 28H92V132H78V143H48V132H36Z" : "M36 28H92V94H82V120H46V94H36Z"}" fill="${c[0]}"/>
    <path d="M41 34H87V77H41Z" fill="${c[2]}"/>
    <path d="M47 58H53V64H47Z M75 58H81V64H75Z" fill="#282638"/>
    <path d="M57 71H71V75H57Z" fill="${c[1]}"/>
    <path d="M31 91H97V143H31Z" fill="${c[1]}"/>
    <path d="M31 91H97V101H31Z" fill="${c[2]}"/>
    <path d="M21 96H31V143H21Z M97 96H107V143H97Z" fill="${c[0]}"/>
    ${bows ? `<path d="M38 35 23 24 37 19 44 31 52 19 66 24 48 39Z" fill="${c[1]}"/>` : ""}
    <path d="M31 143H57V152H31Z M71 143H97V152H71Z" fill="#292638"/>
    <path d="M36 103H92" stroke="${c[0]}" stroke-width="4"/>
  </svg>`;
}

function card(skin: SkinCandidate, index: number): string {
  const tags = [...skin.features.style, ...skin.features.palette].slice(0, 3);
  const isSaved = saved.has(skin.id);
  return `<article class="skin-card">
    <div class="art-wrap art-${index % 5}">
      <span class="skin-number">SKIN / ${skin.id}</span>
      ${art(skin)}
      <button class="save-btn ${isSaved ? "is-saved" : ""}" data-save="${skin.id}" aria-label="${isSaved ? "Unsave" : "Save"} ${skin.name}">${isSaved ? "♥" : "♡"}</button>
    </div>
    <div class="skin-info">
      <div class="skin-title"><h3>${skin.name}</h3><span class="mini-dot"></span></div>
      <div class="tag-row">${tags.map(tag => `<span class="tag">${tag}</span>`).join("")}</div>
      <div class="card-actions">
        <button class="vote vote-no" data-vote="no" data-id="${skin.id}"><span>×</span> ${stage === "onboarding" ? "Not my style" : "Less like this"}</button>
        <button class="vote vote-yes" data-vote="yes" data-id="${skin.id}"><span>♥</span> ${stage === "onboarding" ? "I like it" : "More like this"}</button>
      </div>
    </div>
  </article>`;
}

function render(): void {
  const app = document.querySelector<HTMLDivElement>("#app")!;
  const onboarding = stage === "onboarding";
  const list = onboarding
    ? samples.filter(s => !ratings.some(r => r.skinId === s.id)).slice(0, Math.max(0, 10 - ratings.length))
    : recommend(samples, ratings, 10);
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
          <p>${onboarding ? 'A few quick choices help us understand your style. Keep what you love, skip what you don’t.' : 'Your first taste profile is in. These styles are ranked using the choices you made.'}</p>
          <div class="hero-note"><span>✦</span> No wrong answers. Just your taste.</div>
        </div>
        <div class="hero-art" aria-hidden="true"><div class="orbit orbit-a"></div><div class="orbit orbit-b"></div><div class="hero-spark spark-a">✦</div><div class="hero-spark spark-b">✧</div><div class="hero-cube"><div class="cube-face cube-front">S</div><div class="cube-face cube-side"></div><div class="cube-face cube-top"></div></div><div class="hero-caption">STYLE IS<br>PERSONAL</div></div>
      </section>
      <section class="discovery-panel">
        <div class="panel-top"><div><span class="section-kicker">${onboarding ? "01 — GETTING TO KNOW YOU" : "02 — YOUR PERSONAL PICKS"}</span><h2>${onboarding ? "Build your taste profile" : "Made from your taste"}</h2></div><div class="step-count"><strong>${count.toString().padStart(2,"0")}</strong><span> / 10<br>RATINGS</span></div></div>
        <div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div>
        <div class="progress-caption"><span>${onboarding ? (count === 0 ? "Start by choosing the styles you like." : "Nice. Your style profile is taking shape.") : "Your first recommendations are ready."}</span><span>${Math.round(percent)}%</span></div>
      </section>
      <section class="collection-heading"><div><span class="section-kicker">THE LINEUP</span><h2>${onboarding ? "Which ones feel like you?" : "Your recommended styles"}</h2></div><span class="result-count">${list.length} STYLES</span></section>
      <section class="grid">${list.map(card).join("")}</section>
      ${onboarding && count === 0 ? '<div class="hint"><span>↳</span> Tap <b>I like it</b> or <b>Not my style</b> on each card to teach us your taste.</div>' : ""}
      ${!onboarding ? '<div class="next-step"><div><span class="section-kicker">KEEP EXPLORING</span><h3>Want to refine your taste?</h3><p>Rate another set to make your recommendations more personal.</p></div><button id="restart">Rate another set <span>→</span></button></div>' : ""}
      <div class="bottom-line"><span>✳ SKINTASTE</span><span>DEMO EDITION · SAMPLE ARTWORK</span></div>
    </main>
    <footer><span>Made for people who love their Minecraft look.</span><span>YOUR STYLE, YOUR RULES.</span></footer>
    <div class="toast ${notice ? "show" : ""}" role="status">${notice}</div>`;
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

function vote(id: string, liked: boolean): void {
  ratings = ratings.filter(r => r.skinId !== id);
  ratings.push({ skinId: id, liked });
  notice = liked ? "Added to your style profile" : "Preference updated";
  if (stage === "onboarding" && ratings.length >= REQUIRED_ONBOARDING_RATINGS) stage = "recommendations";
  render();
}
render();
