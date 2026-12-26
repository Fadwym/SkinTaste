# Skin data, licensing and privacy policy

## Skin ingestion

NameMC is the sole discovery source for this project. Its current terms prohibit automated collection from website pages and permit use of public APIs only according to their documentation and limits. Until NameMC publishes applicable API documentation or grants permission, do not crawl its pages, use undocumented endpoints, or automate page extraction. Users may manually copy a UUID displayed on a public NameMC profile; the app can then resolve the current texture through Minecraft profile services.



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
