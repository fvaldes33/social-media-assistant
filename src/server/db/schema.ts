import { User } from "better-auth";
import { relations, sql } from "drizzle-orm";
import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// ============================================================================
// Enums / Constants
// ============================================================================

export const STYLES = ["ai-image", "text-card"] as const;
export type Style = (typeof STYLES)[number];

export const CARD_VARIANTS = [
  "clean-authority",
  "data-card",
  "quote",
  "split",
  "insight",
  "bold-statement",
  "list",
] as const;
export type CardVariant = (typeof CARD_VARIANTS)[number];

export const POST_STATUSES = [
  "draft",
  "approved",
  "rejected",
  "posted",
] as const;
export type PostStatus = (typeof POST_STATUSES)[number];

export const TONE_OPTIONS = ["formal", "friendly", "spicy", "minimal"] as const;
export type ToneOption = (typeof TONE_OPTIONS)[number];

// ============================================================================
// Zod Schemas
// ============================================================================

// Variation history Zod schemas
export const textVariationSchema = z.object({
  id: z.string(),
  hook: z.string(),
  caption: z.string(),
  hashtags: z.array(z.string()),
  feedback: z.string(),
  tone: z.enum(TONE_OPTIONS).nullable(),
  createdAt: z.string(),
  accepted: z.boolean(),
});

export const aiImageSchema = z.object({
  type: z.literal("ai-image"),
  prompt: z
    .string()
    .describe(
      "Detailed photorealistic image generation prompt with lighting, composition, mood, and atmosphere"
    ),
});

export const textCardContentSchema = z.discriminatedUnion("variant", [
  z.object({
    variant: z.literal("clean-authority"),
    text: z.string().describe("The main text/headline to display on card"),
  }),
  z.object({
    variant: z.literal("data-card"),
    text: z.string().describe("The main text/headline to display on card"),
    stat: z.string().optional().describe("The stat to display on card"),
    label: z.string().optional().describe("The label to display on card"),
  }),
  z.object({
    variant: z.literal("quote"),
    text: z.string().describe("The pull quote text to display on card"),
  }),
  z.object({
    variant: z.literal("split"),
    headline: z.string().describe("The main headline to display on card"),
    text: z.string().describe("The subheading text to display on card"),
  }),
  z.object({
    variant: z.literal("insight"),
    text: z.string().describe("The main text/headline to display on card"),
    category: z.string().describe("The category to display on card"),
  }),
  z.object({
    variant: z.literal("bold-statement"),
    text: z.string().describe("The main text/headline to display on card"),
  }),
  z.object({
    variant: z.literal("list"),
    title: z.string().describe("The title to display on card"),
    items: z.array(z.string()).describe("The items to display on card"),
  }),
]);

export const textCardSchema = z.object({
  type: z.literal("text-card"),
  content: textCardContentSchema,
});

export const mediaConfigSchema = z.discriminatedUnion("type", [
  aiImageSchema,
  textCardSchema,
]);

export const imageVariationSchema = z.object({
  id: z.string(),
  media: mediaConfigSchema,
  imageUrl: z.string().nullable(),
  imageKey: z.string().nullable(),
  feedback: z.string(),
  createdAt: z.string(),
  accepted: z.boolean(),
});

export const variationHistorySchema = z.object({
  textVariations: z.array(textVariationSchema),
  imageVariations: z.array(imageVariationSchema),
});

// TypeScript types
export type ImageMedia = z.infer<typeof aiImageSchema>;
export type TextCardMedia = z.infer<typeof textCardSchema>;
export type TextCardContent = z.infer<typeof textCardContentSchema>;
export type MediaConfig = z.infer<typeof mediaConfigSchema>;
export type TextVariation = z.infer<typeof textVariationSchema>;
export type ImageVariation = z.infer<typeof imageVariationSchema>;
export type VariationHistory = z.infer<typeof variationHistorySchema>;

// ============================================================================
// Auth Tables (better-auth generated)
// ============================================================================

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" })
    .default(false)
    .notNull(),
  image: text("image"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .$onUpdate(() => new Date())
    .notNull(),
  role: text("role").default("user"),
});

export const session = sqliteTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .$onUpdate(() => new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_userId_idx").on(table.userId)]
);

export const account = sqliteTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: integer("access_token_expires_at", {
      mode: "timestamp_ms",
    }),
    refreshTokenExpiresAt: integer("refresh_token_expires_at", {
      mode: "timestamp_ms",
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("account_userId_idx").on(table.userId)]
);

export const verification = sqliteTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)]
);

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  posts: many(posts, { relationName: "creator" }),
  approvedPosts: many(posts, { relationName: "approver" }),
  rejectedPosts: many(posts, { relationName: "rejector" }),
  postedPosts: many(posts, { relationName: "poster" }),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));

// ============================================================================
// Posts Table
// ============================================================================

export const posts = sqliteTable(
  "posts",
  {
    id: text("id").primaryKey(),
    pillar: text("pillar").notNull(),
    mainIdea: text("main_idea").notNull(),
    hook: text("hook").notNull(),
    caption: text("caption").notNull(),
    hashtags: text("hashtags", { mode: "json" }).$type<string[]>(), // JSON array
    style: text("style", { enum: STYLES }).notNull(),
    media: text("media", { mode: "json" }).notNull().$type<MediaConfig>(), // JSON MediaConfig
    imageUrl: text("image_url"),
    imageKey: text("image_key"), // R2 object key
    status: text("status", { enum: POST_STATUSES }).notNull().default("draft"),
    batchId: text("batch_id").notNull(),
    history: text("history", { mode: "json" }).$type<VariationHistory>(), // JSON storing variation history
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }), // User who generated
    approvedBy: text("approved_by").references(() => user.id, {
      onDelete: "set null",
    }), // User who approved
    rejectedBy: text("rejected_by").references(() => user.id, {
      onDelete: "set null",
    }), // User who rejected
    postedBy: text("posted_by").references(() => user.id, {
      onDelete: "set null",
    }), // User who posted
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("posts_batch_id_idx").on(table.batchId),
    index("posts_status_idx").on(table.status),
    index("posts_created_at_idx").on(table.createdAt),
  ]
);

export const postsRelations = relations(posts, ({ one }) => ({
  creator: one(user, {
    fields: [posts.createdBy],
    references: [user.id],
    relationName: "creator",
  }),
  approver: one(user, {
    fields: [posts.approvedBy],
    references: [user.id],
    relationName: "approver",
  }),
  rejector: one(user, {
    fields: [posts.rejectedBy],
    references: [user.id],
    relationName: "rejector",
  }),
  poster: one(user, {
    fields: [posts.postedBy],
    references: [user.id],
    relationName: "poster",
  }),
}));

// ============================================================================
// Brand Config Table
// ============================================================================

export const brandConfig = sqliteTable("brand_config", {
  id: integer("id").primaryKey({ autoIncrement: false }).default(1), // Single row
  name: text("name").notNull(),
  persona: text("persona").notNull(),
  audience: text("audience").notNull(),
  voiceAdjectives: text("voice_adjectives", { mode: "json" })
    .notNull()
    .$type<string[]>(), // JSON array
  contentPillars: text("content_pillars", { mode: "json" })
    .notNull()
    .$type<string[]>(), // JSON array
  topics: text("topics", { mode: "json" }).notNull().$type<string[]>(), // JSON array
  bannedPhrases: text("banned_phrases", { mode: "json" })
    .notNull()
    .$type<string[]>(), // JSON array
  postCountPerDay: integer("post_count_per_day").notNull().default(3),
  primaryColor: text("primary_color").notNull().default("#000000"), // Hex color
  secondaryColor: text("secondary_color").notNull().default("#666666"), // Hex color
  tertiaryColor: text("tertiary_color").notNull().default("#999999"), // Hex color
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .$onUpdate(() => new Date())
    .notNull(),
});

// Schema for selecting posts - validates query results
export const selectPostSchema = createSelectSchema(posts, {
  hashtags: z.array(z.string()).nullable(),
  media: mediaConfigSchema,
  history: variationHistorySchema.nullable(),
});

// Schema for inserting posts - validates API input
export const insertPostSchema = createInsertSchema(posts, {
  id: z.string().min(1),
  pillar: z.string().min(1).max(100),
  mainIdea: z.string().min(1).max(500),
  hook: z.string().min(1).max(300),
  caption: z.string().min(1).max(2200), // Instagram caption limit
  hashtags: z.array(z.string()).nullable().optional(),
  style: z.enum(STYLES),
  media: mediaConfigSchema,
  imageUrl: z.string().url().nullable().optional(),
  imageKey: z.string().nullable().optional(),
  status: z.enum(POST_STATUSES).default("draft"),
  batchId: z.string().min(1),
}).omit({
  // These will be set programmatically
  createdAt: true,
  updatedAt: true,
});

// Schema for updating posts - all fields optional except id
export const updatePostSchema = insertPostSchema.partial().extend({
  id: z.string().min(1),
});

// Brand config Zod schemas
export const selectBrandConfigSchema = createSelectSchema(brandConfig, {
  voiceAdjectives: z.array(z.string()),
  contentPillars: z.array(z.string()),
  topics: z.array(z.string()),
  bannedPhrases: z.array(z.string()),
});

export const insertBrandConfigSchema = createInsertSchema(brandConfig, {
  name: z.string().min(1).max(100),
  persona: z.string().min(1).max(500),
  audience: z.string().min(1).max(500),
  voiceAdjectives: z.array(z.string()).min(1),
  contentPillars: z.array(z.string()).min(1),
  topics: z.array(z.string()).min(1),
  bannedPhrases: z.array(z.string()),
  postCountPerDay: z.number().min(1).max(10),
  primaryColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Must be a valid hex color"),
  secondaryColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Must be a valid hex color"),
  tertiaryColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Must be a valid hex color"),
}).omit({ id: true, createdAt: true, updatedAt: true });

export const updateBrandConfigSchema = insertBrandConfigSchema.partial();

// ============================================================================
// TypeScript Types
// ============================================================================

export type Post = typeof posts.$inferSelect;
export type NewPost = typeof posts.$inferInsert;
export type InsertPost = z.input<typeof insertPostSchema>;
export type UpdatePost = z.input<typeof updatePostSchema>;

// Parsed post with hashtags as array, media as MediaConfig, history parsed, and creator email from join
export type ParsedPost = Post & {
  creator: User | null;
  approver: User | null;
  rejector: User | null;
  poster: User | null;
};

// Brand config types
export type BrandConfig = typeof brandConfig.$inferSelect;
export type NewBrandConfig = typeof brandConfig.$inferInsert;
export type InsertBrandConfig = z.input<typeof insertBrandConfigSchema>;
export type UpdateBrandConfig = z.input<typeof updateBrandConfigSchema>;

// Parsed brand config with arrays
export type ParsedBrandConfig = BrandConfig;
