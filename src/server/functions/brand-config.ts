import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getBrandConfig, updateBrandConfig } from "../services/brand-config";
import { authMiddleware } from "../middleware/auth";

// ============================================================================
// Get Brand Config
// ============================================================================

export const getBrandConfigFn = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async () => {
    return await getBrandConfig();
  });

// ============================================================================
// Update Brand Config
// ============================================================================

const updateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  persona: z.string().min(1).max(500).optional(),
  audience: z.string().min(1).max(500).optional(),
  voiceAdjectives: z.array(z.string()).min(1).optional(),
  contentPillars: z.array(z.string()).min(1).optional(),
  topics: z.array(z.string()).min(1).optional(),
  bannedPhrases: z.array(z.string()).optional(),
  postCountPerDay: z.number().min(1).max(10).optional(),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Must be a valid hex color").optional(),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Must be a valid hex color").optional(),
  tertiaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Must be a valid hex color").optional(),
});

export const updateBrandConfigFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .inputValidator(updateSchema)
  .handler(async ({ data }) => {
    return await updateBrandConfig(data);
  });
