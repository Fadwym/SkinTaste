# Skin data, licensing and privacy policy

## Skin ingestion

NameMC is the sole intended discovery source. The website importer accepts a skin page URL (`namemc.com/skin/<hash>`) or the corresponding direct PNG URL (`s.namemc.com/i/<hash>.png`), and converts the skin-page form to the direct PNG address. It also accepts a UUID displayed on a public NameMC profile and resolves the player’s current texture through Minecraft profile services. Imported NameMC links are saved in the current browser only. NameMC’s terms prohibit automated collection from website pages except through documented public APIs used according to their documentation and limits. Therefore, do not crawl pages, call undocumented endpoints, or automate bulk page extraction; bulk discovery requires a documented API or explicit permission.



A downloadable Minecraft skin is not automatically licensed for redistribution, modification, or machine-learning use. Before importing a source, record:

- source URL and creator attribution where available
- license or explicit permission
- retrieval date and source terms
- texture dimensions, model type, file hash and validation result
- whether local analysis, derivative generation, display, and redistribution are permitted

If the license is unclear, do not add the PNG to a redistributable training or sample bundle. Prefer storing metadata and a source link, or exclude it.

## Privacy

- Collect only account identifiers and ratings needed to provide the service.
- Likes and dislikes are explicit preference data.
- Do not use ratings for advertising profiles or sell user preference data.
- Provide account deletion and rating reset controls before public launch.
- Discord OAuth should request the minimum scopes (normally `identify`, not broad account access).

## Safety and quality

Reject malformed textures, unexpected dimensions, invalid formats, and unsupported model layouts. Keep pixel edges crisp. Never smooth or resample skin textures during editing.
