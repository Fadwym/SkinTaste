# SkinTaste

**Discover Minecraft skins that match your taste.**

SkinTaste is a Minecraft skin discovery and personalization platform. Users rate skins, the recommendation engine learns their preferences, and the platform suggests increasingly relevant skins. The same backend is designed to power the website and a future Discord bot.

## Project status

Early foundation — not production-ready yet.

- [x] Project architecture and contribution rules
- [x] Initial preference-learning engine
- [x] NameMC skin-link importer (skin page URL and direct PNG URL)\n- [ ] Bulk NameMC discovery (only through a documented public API or explicit permission)
- [ ] Real skin dataset and license audit
- [ ] Minecraft skin PNG validation and UV-aware preview
- [ ] Persistent database and user accounts
- [ ] Discord OAuth
- [ ] Production skin generation and export
- [ ] Discord bot

## Repository layout

- `apps/web` — browser experience
- `packages/recommender` — reusable preference-learning logic
- `database` — schema and migrations
- `docs` — data, privacy, licensing and architecture notes

## Core principles

1. Preserve Minecraft skin texture correctness: 64×64 PNG, valid alpha, correct UV layout, and Slim/Classic model metadata.
2. Learn from explicit likes and dislikes, not hidden tracking.
3. Treat each creator's skin and license with respect. A public download is not automatically permission to redistribute or train on it.
4. Keep the recommendation engine independent from the website so Discord can reuse it.
5. Never claim a generated skin is tested in-game unless it has actually been validated.

## Skin discovery

NameMC is the only intended discovery source. The project does not crawl NameMC pages or call undocumented NameMC endpoints. The website accepts a NameMC skin page URL (`namemc.com/skin/...`), its direct PNG URL (`s.namemc.com/i/...png`), or a profile UUID. Skin-page links are resolved to their corresponding original PNG URL and saved in the current browser. The app can also resolve a profile UUID through Minecraft profile services. Bulk automated page collection remains disabled unless NameMC provides a documented API or permission.

## Development

The initial recommender prototype uses TypeScript and has no external service dependency. See `packages/recommender/README.md`.

## License

The project's own code is licensed under MIT. This does not grant rights to third-party Minecraft skins, datasets, images, trademarks, or other assets. See [DATA_POLICY.md](docs/DATA_POLICY.md).
