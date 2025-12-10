import { eq } from "drizzle-orm";
import { db, brandConfig, type BrandConfig, type ParsedBrandConfig } from "../db";

// ============================================================================
// Cache (brand config doesn't change often)
// ============================================================================

let cachedConfig: ParsedBrandConfig | null = null;
let cacheTimestamp: number = 0;
const CACHE_TTL = 1000 * 60 * 5; // 5 minutes

// ============================================================================
// Parse Brand Config
// ============================================================================

function parseBrandConfig(config: BrandConfig): ParsedBrandConfig {
  return config;
}

// ============================================================================
// Get Brand Config (with caching)
// ============================================================================

export async function getBrandConfig(): Promise<ParsedBrandConfig> {
  // Return cached if valid
  if (cachedConfig && Date.now() - cacheTimestamp < CACHE_TTL) {
    return cachedConfig;
  }

  // Fetch from database (single row table, id=1)
  const result = await db.query.brandConfig.findFirst({
    where: eq(brandConfig.id, 1),
  });

  if (!result) {
    throw new Error("Brand configuration not found. Run migrations.");
  }

  // Parse and cache
  cachedConfig = parseBrandConfig(result);
  cacheTimestamp = Date.now();

  return cachedConfig;
}

// ============================================================================
// Update Brand Config
// ============================================================================

export async function updateBrandConfig(
  updates: Partial<ParsedBrandConfig>
): Promise<ParsedBrandConfig> {
  // Transform arrays to JSON strings for database
  const dbUpdates: Partial<BrandConfig> = {
    ...updates,
    updatedAt: new Date(),
  };

  // Update database
  await db.update(brandConfig).set(dbUpdates).where(eq(brandConfig.id, 1));

  // Invalidate cache
  cachedConfig = null;

  // Return fresh config
  return getBrandConfig();
}

// ============================================================================
// Clear Cache (useful for testing or forced refresh)
// ============================================================================

export function clearBrandConfigCache(): void {
  cachedConfig = null;
  cacheTimestamp = 0;
}
