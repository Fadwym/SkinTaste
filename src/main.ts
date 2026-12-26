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
let batch = samples.slice(0, REQUIRED_ONBOARDING_RATINGS);
let stage: "onboarding" | "recommendations" = "onboarding";

function art(skin: SkinCandidate, index: number): string {
  const palette = skin.features.palette[0];
  const colors: Record<string, string[]> = {
    dark: ["#29233c", "#78628f", "#c5a6d9"], pastel: ["#f3c9df", "#c4b8e9", "#fff0d9"],
    vivid: ["#e45f78", "#5a9cdb", "#f5cf68"], earthy: ["#496b56", "#b28b61", "#e0c99b"],
    neutral: ["#565968", "#a9a8b7", "#e6dce0"], purple: ["#49345f", "#9b71bd", "#e4c4ef"],
    pink: ["#bd668f", "#e9a8c8", "#ffe0e8"], green: ["#426c56", "#8eaf7d", "#d7d9a8"],
    blue: ["#344f83", "#759acb", "#d1e4f8"], red: ["#7e3046", "#c45c66", "#f1b1a1"],
    yellow: ["#8b7035", "#d5b75e", "#f5e1a1"]
  };
  const c = colors[palette] ?? colors.dark;
  const hair = skin.features.hair.includes("long");
  const extra = skin.features.details.includes("wings");
  return `<svg class="skin-art" viewBox="0 0 120 150" role="img" aria-label="Pixel-art placeholder for ${skin.name}">
    ${extra ? `<path d="M24 69 L4 42 L27 51 L15 24 L43 49 M96 69 L116 42 L93 51 L105 24 L77 49" fill="${c[2]}" opacity=".75"/>` : ""}
    <path d="${hair ? "M35 30 H85 V112 H74 V126 H46 V112 H35 Z" : "M35 30 H85 V91 H75 V112 H45 V91 H35 Z"}" fill="${c[0]}"/>
    <path d="M39 34 H81 V73 H39 Z" fill="${c[2]}"/>
    <path d="M44 55 H50 V61 H44 Z M70 55 H76 V61 H70 Z" fill="#292638"/>
    <path d="M53 68 H67 V72 H53 Z" fill="${c[1]}"/>
    <path d="M31 88 H89 V137 H31 Z" fill="${c[1]}"/>
    <path d="M31 88 H89 V97 H31 Z" fill="${c[2]}"/>
    <path d="M20 91 H31 V137 H20 Z M89 91 H100 V137 H89 Z" fill="${c[0]}"/>
    ${skin.features.details.includes("bows") ? `<path d="M35 34 L22 24 L34 20 L39 31 L45 20 L57 24 L43 36 Z" fill="${c[1]}"/>` : ""}
    <path d="M31 137 H55 V145 H31 Z M65 137 H89 V145 H65 Z" fill="#282638"/>
    <path d="M35 97 H85" stroke="${c[0]}" stroke-width="3"/>
  </svg>`;
}

function card(skin: SkinCandidate, index: number, mode: "rate" | "pick"): string {
  return `<article class="skin-card">
    <div class="art-wrap tone-${index % 4}">${art(skin, index)}</div>
    <div class="skin-meta"><div><h3>${skin.name}</h3><p>${skin.features.style.join(" · ")}</p></div><span class="skin-id">#${skin.id}</span></div>
    <div class="card-actions">
      <button class="vote no" data-id="${skin.id}" data-vote="no" aria-label="Dislike ${skin.name}">×</button>
      <button class="vote yes" data-id="${skin.id}" data-vote="yes" aria-label="Like ${skin.name}">♥</button>
    </div>
  </article>`;
}

function render(): void {
  const app = document.querySelector<HTMLDivElement>("#app")!;
  const rated = ratings.length;
  const onboarding = stage === "onboarding";
  const list = onboarding ? batch : recommend(samples, ratings, 10);
  app.innerHTML = `
    <header class="topbar"><a class="brand" href="#"><span class="brand-mark">S</span> SkinTaste</a><span class="top-note">A little more your style.</span><button class="login" disabled title="Discord sign-in is planned">Discord sign-in · soon</button></header>
    <main>
      <section class="intro"><div class="eyebrow"><span></span> MINECRAFT SKIN DISCOVERY</div>
        <h1>${onboarding ? "Find your kind of" : "A little closer to"} <em>skin.</em></h1>
        <p>${onboarding ? "Rate ten styles. We'll use your choices to shape your first recommendations." : "Your first preference profile is ready. Keep rating to make it smarter."}</p>
      </section>
      <section class="progress"><div><span>${onboarding ? "YOUR STYLE STARTER" : "YOUR DISCOVERY BATCH"}</span><b>${rated} / 10 ratings</b></div><div class="bar"><i style="width:${Math.min(100, rated / 10 * 100)}%"></i></div></section>
      <section class="grid">${list.map((skin, index) => card(skin, index, onboarding ? "rate" : "pick")).join("")}</section>
      <section class="footnote"><span>✦</span> ${onboarding ? "Like or dislike each card. Your first ten ratings unlock personalized picks." : "These are feature-based demo recommendations, not downloadable Minecraft skins yet."}</section>
      <div class="bottom-actions">${onboarding ? '<button id="reset" class="quiet">Reset ratings</button>' : '<button id="again" class="quiet">Rate another batch</button>'}<span>Prototype · sample styles only</span></div>
    </main>
    <footer><span>SkinTaste</span><span>Built around your taste, not your tracking.</span></footer>`;
  app.querySelectorAll<HTMLButtonElement>("[data-vote]").forEach((button) => {
    button.addEventListener("click", () => vote(button.dataset.id!, button.dataset.vote === "yes"));
  });
  document.querySelector("#reset")?.addEventListener("click", () => { ratings = []; stage = "onboarding"; batch = samples.slice(0, 10); render(); });
  document.querySelector("#again")?.addEventListener("click", () => { stage = "recommendations"; render(); });
}

function vote(id: string, liked: boolean): void {
  if (ratings.some((rating) => rating.skinId === id)) return;
  ratings.push({ skinId: id, liked });
  if (stage === "onboarding" && ratings.length >= REQUIRED_ONBOARDING_RATINGS) {
    stage = "recommendations";
  } else if (stage === "onboarding") {
    const remaining = samples.filter((skin) => !ratings.some((rating) => rating.skinId === skin.id));
    batch = remaining.slice(0, 10 - ratings.length);
  }
  render();
}

render();
