import { mkdir, writeFile } from "node:fs/promises";

const endpoint = "https://mosaicary.com/api/skins?source=all&size=64&sort=popular&per=48&page=1";
const response = await fetch(endpoint, {
  headers: {
    "Accept": "application/json",
    "User-Agent": "SkinTaste/0.1.0 (+https://github.com/Fadwym/SkinTaste)"
  }
});

if (!response.ok) {
  throw new Error(`Mosaicary catalogue request failed: HTTP ${response.status}`);
}

const payload = await response.json();
if (!Array.isArray(payload.skins)) {
  throw new Error("Mosaicary returned an unexpected catalogue response.");
}

const skins = payload.skins
  .filter(skin => skin && skin.id && skin.name && skin.picture && skin.page && ["classic", "slim"].includes(skin.arms))
  .map(skin => ({
    id: String(skin.id),
    name: String(skin.name),
    picture: String(skin.picture),
    page: String(skin.page),
    by: skin.by == null ? null : String(skin.by),
    arms: skin.arms,
    license: skin.license == null ? null : String(skin.license),
    author: skin.author && skin.author.name && skin.author.url
      ? { name: String(skin.author.name), url: String(skin.author.url) }
      : null,
    tags: Array.isArray(skin.tags) ? skin.tags.map(String) : []
  }));

if (skins.length < 10) {
  throw new Error(`Only ${skins.length} usable skins were returned; at least 10 are required.`);
}

await mkdir("public/catalog", { recursive: true });
await writeFile("public/catalog/skins.json", JSON.stringify({
  source: "Mosaicary",
  sourceUrl: "https://mosaicary.com/skins",
  fetchedAt: new Date().toISOString(),
  total: Number.isFinite(payload.total) ? payload.total : skins.length,
  next: typeof payload.next === "string" ? payload.next : null,
  skins
}, null, 2));
console.log(`Prepared ${skins.length} real Minecraft skins from Mosaicary.`);
