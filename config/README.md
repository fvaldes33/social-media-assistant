# Configuration

## Brand Configuration (Database-based)

As of the latest migration, the brand configuration has been moved to the database.

- **Legacy file**: `brand.json` is kept for reference only and is no longer used at runtime
- **Active config**: Brand configuration is now stored in the `brand_config` table (D1 database)
- **Edit interface**: Use the Settings UI at `/settings` to update brand configuration
- **Migration**: The data from `brand.json` has been migrated to the database as seed data

### Accessing Brand Config in Code

```typescript
import { getBrandConfig } from "@/server/services/brand-config";

// In server functions or services
const config = await getBrandConfig();
```

### Brand Config Schema

The brand configuration includes:
- `name`: Brand name
- `persona`: Brand personality description
- `audience`: Target audience description
- `voiceAdjectives`: Array of voice characteristics
- `contentPillars`: Array of content themes
- `topics`: Array of specific content topics
- `bannedPhrases`: Array of phrases to avoid
- `postCountPerDay`: Number of posts to generate per day
- `primaryColor`, `secondaryColor`, `tertiaryColor`: Brand colors as hex values

All changes to brand configuration should be made through the Settings UI, which will update the database and invalidate the cache automatically.
