import { generateObject, generateText, type LanguageModel } from "ai";
import { openai } from "@ai-sdk/openai";
import { perplexity } from "@ai-sdk/perplexity";
import { google } from "@ai-sdk/google";
import { groq } from "@ai-sdk/groq";
import { toJSONSchema, z } from "zod";
import config from "../../../config/llm.json";
import type { ToneOption, MediaConfig, Style } from "../db/schema";
import { mediaConfigSchema } from "../db/schema";
import { getBrandConfig } from "./brand-config";

// ============================================================================
// Types
// ============================================================================

export const generatedPostSchema = z.object({
  pillar: z.string().describe("The content pillar this post belongs to"),
  mainIdea: z.string().describe("The core idea or message of the post"),
  hook: z
    .string()
    .describe("An attention-grabbing opening line (max 100 characters)"),
  caption: z
    .string()
    .describe("The full caption text (conversational, 150-300 words)"),
  hashtags: z
    .array(z.string())
    .describe("5-10 relevant hashtags without the # symbol"),
  style: z
    .enum(["ai-image", "text-card"])
    .describe("Whether to generate an AI photo or a text-based card"),
});

// Note: generatedPostsSchema is now created dynamically based on postCountPerDay from database

export type GeneratedPost = z.infer<typeof generatedPostSchema>;

function getModel(provider: string, model: string): LanguageModel {
  switch (provider) {
    case "google":
      return google(model);
    case "openai":
      return openai(model);
    case "perplexity":
      return perplexity(model);
    case "groq":
      return groq(model);
  }
  throw new Error(`Unsupported model provider: ${provider}`);
}

function getResearchModel(): LanguageModel {
  return getModel(config.researchModel.provider, config.researchModel.model);
}

function getGenerationModel(): LanguageModel {
  return getModel(
    config.generationModel.provider,
    config.generationModel.model
  );
}

function getGenerationModelFast(): LanguageModel {
  return getModel(
    config.generationModelFast.provider,
    config.generationModelFast.model
  );
}

function createRepairFunction(schema: z.ZodTypeAny) {
  return async ({ text, error }: { text: string; error: any }) => {
    const fixedObject = await generateObject({
      model: getGenerationModelFast(),
      system:
        "Please attempt to the fix the following JSON object. Please keep the original reason and confidence scores if possible.",
      prompt: `Original JSON: ${text}\n\nError: ${error.message}\n\nCause: ${error.cause}\n\nSchema: ${JSON.stringify(
        toJSONSchema(schema),
        null,
        2
      )}`,
      schema,
    });
    return JSON.stringify(fixedObject.object);
  };
}

// ============================================================================
// Trend Research (Perplexity)
// ============================================================================

export async function researchTrends(): Promise<string> {
  const brandConfig = await getBrandConfig();

  const { text } = await generateText({
    model: getResearchModel(),
    prompt: `Research current trending topics and viral content formats on Instagram and TikTok for parenting content creators.

Focus on:
1. What parenting topics are trending this week?
2. What content formats are getting high engagement (carousels, reels, text posts)?
3. What hooks and caption styles are going viral?
4. Any seasonal or timely topics relevant to parents right now?
5. Trending hashtags in the parenting/mom space

Target audience: ${brandConfig.audience}
Content pillars to focus on: ${brandConfig.contentPillars.join(", ")}

Provide a concise summary with specific, actionable insights for creating engaging content today.`,
  });

  return text;
}

// ============================================================================
// System Prompt
// ============================================================================

const buildSystemPrompt = async (trendResearch?: string) => {
  const brandConfig = await getBrandConfig();

  let prompt = `You are a social media content creator for ${brandConfig.name}.

## Brand Persona
${brandConfig.persona}

## Target Audience
${brandConfig.audience}

## Voice & Tone
Your writing should be: ${brandConfig.voiceAdjectives.join(", ")}.

## Content Pillars
Focus on these topics: ${brandConfig.contentPillars.join(", ")}.

## Suggested Topics
Draw inspiration from: ${brandConfig.topics.join(", ")}.

## Rules
1. NEVER use these phrases: ${brandConfig.bannedPhrases.join(", ")}
2. Keep hooks punchy and under 100 characters
3. Captions should be conversational, not salesy
4. Mix up the content pillars across posts
5. Use relatable, everyday scenarios parents face
6. End captions with a question or call-to-action when appropriate
7. Hashtags should be a mix of broad and niche
8. Never use em-dashes or en-dashes, use regular hyphens

  ## Image Style Guidelines
- Use "ai-image" for lifestyle imagery (families, food, activities)
- Use "text-card" for quotes, tips, lists, or text-heavy content`;

  if (trendResearch) {
    prompt += `

## Current Trends & Insights
Use these real-time insights to make your content timely and engaging:

${trendResearch}`;
  }

  return prompt;
};

// ============================================================================
// Generate Posts
// ============================================================================

export interface GeneratePostsOptions {
  includeTrendResearch?: boolean;
  customPrompt?: string;
  count?: number;
}

// Dynamic schema based on count
function createPostsSchema(count: number) {
  return z.object({
    posts: z.array(generatedPostSchema).length(count),
  });
}

export async function generatePosts(
  options: GeneratePostsOptions = { includeTrendResearch: true }
): Promise<GeneratedPost[]> {
  const brandConfig = await getBrandConfig();
  const postCount = options.count ?? brandConfig.postCountPerDay;

  // Research trends first if enabled (skip for custom prompts)
  let trendResearch: string | undefined;
  if (options.includeTrendResearch && !options.customPrompt) {
    try {
      trendResearch = await researchTrends();
    } catch (error) {
      console.warn("Trend research failed, continuing without:", error);
    }
  }

  // Build prompt based on whether we have a custom prompt
  const userPrompt = options.customPrompt
    ? `Generate ${postCount} social media post${postCount > 1 ? "s" : ""} based on this topic/prompt:

"${options.customPrompt}"

Requirements:
- All posts should relate to the given topic/prompt
- Each post should have a unique angle or perspective on the topic
- Mix image styles when appropriate (ai-photo for lifestyle, text-card for quotes/tips)
- Vary the caption lengths and structures
- Ensure hashtags are relevant to both the topic and the brand
- Maintain brand voice and guidelines

Return exactly ${postCount} post${postCount > 1 ? "s" : ""}.`
    : `Generate ${postCount} unique social media posts for today.

Requirements:
- Each post should cover a DIFFERENT content pillar
- Mix image styles (include both ai-photo and text-card)
- Make content feel fresh and timely
- Vary the caption lengths and structures
- Ensure hashtags are relevant and not repetitive across posts
${trendResearch ? "- Incorporate trending topics and formats from the research" : ""}

Return exactly ${postCount} posts.`;

  const schema = createPostsSchema(postCount);

  const { object } = await generateObject({
    model: getGenerationModel(),
    schema,
    system: await buildSystemPrompt(trendResearch),
    prompt: userPrompt,
    experimental_repairText: createRepairFunction(schema),
  });

  return object.posts;
}

// ============================================================================
// Media Configuration
// ============================================================================

export async function generateMediaConfig(
  post: GeneratedPost
): Promise<MediaConfig> {
  const brandConfig = await getBrandConfig();

  const { object } = await generateObject({
    model: getGenerationModel(),
    schema: mediaConfigSchema,
    system: `You are an expert social media designer for ${brandConfig.name}.

## Rules for Media Generation

For "ai-image":
- Create detailed, photorealistic prompts
- Include lighting, composition, mood, and atmosphere
- Focus on lifestyle photography that resonates with parents

For "text-card":
- Explicitly choose the best variant from the list below based on content
- "clean-authority": Minimal, confident design - general tips and advice
- "data-card": Bold stats display - when you have numbers/percentages (e.g., "78% of parents...")
- "quote": Editorial pull quote style - inspirational quotes or memorable sayings
- "split": Headline + body two-tone design - longer insights with clear headline
- "insight": Category badge with geometric accents - categorized tips (e.g., [MEAL PREP TIP])
- "bold-statement": High contrast, commanding - short, punchy declarations (≤8 words)
- "list": Bullet points or numbered items - step-by-step tips or multi-item lists

- Provide heading (main text, short and punchy)
- Provide optional subheading for additional context
- The heading should be the main display text (not the full caption)
    `,
    prompt: `Generate the media configuration for this post:

Pillar: ${post.pillar}
Main Idea: ${post.mainIdea}
Hook: ${post.hook}
Caption: ${post.caption}
Style: ${post.style}

Create the configuration object strictly following the schema for the chosen style ("${post.style}").`,
    experimental_repairText: createRepairFunction(mediaConfigSchema),
  });

  return object;
}

// ============================================================================
// Text Variations
// ============================================================================

export const textVariationOutputSchema = z.object({
  variations: z.array(
    z.object({
      hook: z.string().describe("Attention-grabbing opening (max 100 chars)"),
      caption: z.string().describe("Full caption text (150-300 words)"),
      hashtags: z.array(z.string()).describe("5-10 relevant hashtags"),
    })
  ),
});

export interface GenerateTextVariationsInput {
  originalPost: {
    pillar: string;
    mainIdea: string;
    hook: string;
    caption: string;
    hashtags: string[];
  };
  userFeedback: string;
  tone?: ToneOption | null;
}

const toneInstructions: Record<ToneOption, string> = {
  formal: "Use more professional, polished language while maintaining warmth",
  friendly:
    "Make it more casual, conversational, and relatable - like talking to a friend",
  spicy: "Add more personality, humor, bold statements, and unexpected takes",
  minimal: "Simplify and condense - fewer words, more impact, cut the fluff",
};

export async function generateTextVariations(
  input: GenerateTextVariationsInput
): Promise<Array<{ hook: string; caption: string; hashtags: string[] }>> {
  const tonePrompt = input.tone
    ? `\n\nTone adjustment: ${toneInstructions[input.tone]}`
    : "";

  const { object } = await generateObject({
    model: getGenerationModel(),
    schema: textVariationOutputSchema,
    system: await buildSystemPrompt(),
    prompt: `Generate 3 variations of this social media post based on user feedback.

Original Post:
- Pillar: ${input.originalPost.pillar}
- Main Idea: ${input.originalPost.mainIdea}
- Hook: ${input.originalPost.hook}
- Caption: ${input.originalPost.caption}
- Hashtags: ${input.originalPost.hashtags.join(", ")}

User Feedback: ${input.userFeedback}${tonePrompt}

Requirements:
- Keep the same core message and main idea
- Apply the user's feedback thoughtfully
- Each variation should feel distinctly different
- Maintain brand voice and guidelines
- Return exactly 3 variations`,
    experimental_repairText: createRepairFunction(textVariationOutputSchema),
  });

  return object.variations;
}

// ============================================================================
// Image Prompt Improvement
// ============================================================================

export interface GenerateImagePromptInput {
  originalPost: {
    pillar: string;
    mainIdea: string;
    hook: string;
    caption: string;
    style: Style;
    media: MediaConfig;
  };
  userFeedback: string;
}

export async function generateImprovedImagePrompt(
  input: GenerateImagePromptInput
): Promise<MediaConfig> {
  const { object } = await generateObject({
    model: getGenerationModel(),
    schema: mediaConfigSchema,
    system: `You are an expert at creating image generation prompts and text card configurations for social media content.

For ai-image style:
- Create detailed, photorealistic prompts
- Include lighting, composition, mood, and atmosphere
- Focus on lifestyle photography that resonates with parents
- Describe specific scenes, expressions, and settings

For text-card style:
- Explicitly choose the best variant for the content
- Write heading (main text, short and punchy)
- Optionally provide subheading for context
- Make it quotable and shareable`,
    prompt: `Improve this media configuration based on user feedback.

Post Context:
- Pillar: ${input.originalPost.pillar}
- Main Idea: ${input.originalPost.mainIdea}
- Hook: ${input.originalPost.hook}
- Caption (excerpt): ${input.originalPost.caption.slice(0, 200)}...
- Style: ${input.originalPost.style}

Current Media Config:
${JSON.stringify(input.originalPost.media, null, 2)}

User Feedback:
${input.userFeedback}

Generate an improved media configuration that addresses the feedback while staying relevant to the post content.`,
    experimental_repairText: createRepairFunction(mediaConfigSchema),
  });

  return object;
}
