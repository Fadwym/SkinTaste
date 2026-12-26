# Skin data, licensing and privacy policy

## Skin ingestion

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
