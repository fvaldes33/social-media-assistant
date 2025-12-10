import { env } from "cloudflare:workers";
import { getBrandConfig } from "./brand-config";
import type { TextCardContent } from "../db/schema";

/**
 * Dynamic SVG Card Generator with Multiple Variants
 * Uses brand colors from database configuration
 */

// ============================================================================
// Types
// ============================================================================

export interface TextCardOptions {
  caption: string; // Full post caption for context
  heading: string; // Main text to display prominently
  subheading?: string; // Optional secondary text
  brandName: string;
  primaryColor: string;
  secondaryColor: string;
  tertiaryColor: string;
}

// Internal type for variant generators that includes the rendered text
interface VariantGeneratorOptions extends TextCardOptions {
  text: string; // The formatted display text (heading + subheading)
}

export interface GeneratedTextCard {
  url: string;
  key: string;
}

// ============================================================================
// Color Utilities
// ============================================================================

// Cream/light fallback for readability
const CREAM = "#F8F4EF";
const DARK = "#161617";

// Font stack
const FONT_SANS =
  "'SF Pro Display', 'SF Pro Icons', 'Helvetica Neue', Helvetica, Arial, sans-serif";

// ============================================================================
// Helpers
// ============================================================================

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapText(text: string, maxCharsPerLine: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    if ((currentLine + " " + word).trim().length <= maxCharsPerLine) {
      currentLine = (currentLine + " " + word).trim();
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}

// ============================================================================
// VARIANT 1: Clean Authority
// Minimal, confident, clear
// ============================================================================
function generateCleanAuthoritySVG(options: VariantGeneratorOptions): string {
  const { text, brandName, primaryColor } = options;

  const width = 1080;
  const height = 1350;
  const lines = wrapText(text, 28);
  const fontSize = Math.min(72, Math.floor(850 / Math.max(lines.length, 3)));
  const lineHeight = fontSize * 1.35;
  const textBlockHeight = lines.length * lineHeight;
  const startY = (height - textBlockHeight) / 2 + fontSize * 0.3;

  const textElements = lines
    .map((line, i) => {
      const y = startY + i * lineHeight;
      return `<text x="${width / 2}" y="${y}" text-anchor="middle" fill="${DARK}" font-family="${FONT_SANS}" font-size="${fontSize}" font-weight="400" letter-spacing="-1">${escapeXml(line)}</text>`;
    })
    .join("\n    ");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <!-- Background -->
  <rect width="${width}" height="${height}" fill="${CREAM}"/>

  <!-- Top accent line -->
  <rect x="80" y="80" width="120" height="4" fill="${primaryColor}"/>

  <!-- Main text -->
  <g>
    ${textElements}
  </g>

  <!-- Bottom brand mark -->
  <g transform="translate(${width / 2}, ${height - 100})">
    <line x1="-40" y1="0" x2="40" y2="0" stroke="${DARK}" stroke-width="1" opacity="0.3"/>
    <text x="0" y="45" text-anchor="middle" fill="${DARK}" font-family="${FONT_SANS}" font-size="24" font-weight="500" letter-spacing="3" opacity="0.5">@${brandName.toLowerCase()}</text>
  </g>
</svg>`;
}

// ============================================================================
// VARIANT 2: Data Card
// Bold stats emphasis with metric styling
// ============================================================================
function generateDataCardSVG(
  options: VariantGeneratorOptions & { stat?: string; label?: string }
): string {
  const { text, stat, label, brandName, primaryColor } = options;

  const width = 1080;
  const height = 1350;
  const lines = wrapText(text, 26);
  const fontSize = 48;
  const lineHeight = fontSize * 1.4;

  const textElements = lines
    .map((line, i) => {
      const y = 750 + i * lineHeight;
      return `<text x="80" y="${y}" fill="${CREAM}" font-family="${FONT_SANS}" font-size="${fontSize}" font-weight="400" opacity="0.85">${escapeXml(line)}</text>`;
    })
    .join("\n    ");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <!-- Background -->
  <rect width="${width}" height="${height}" fill="${DARK}"/>

  <!-- Subtle grid pattern -->
  <defs>
    <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse">
      <path d="M 60 0 L 0 0 0 60" fill="none" stroke="${CREAM}" stroke-width="0.5" opacity="0.08"/>
    </pattern>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#grid)"/>

  <!-- Accent corner -->
  <rect x="0" y="0" width="8" height="200" fill="${primaryColor}"/>

  <!-- Stat display -->
  ${
    stat
      ? `
  <text x="80" y="320" fill="${primaryColor}" font-family="${FONT_SANS}" font-size="180" font-weight="400">${escapeXml(stat)}</text>
  <text x="80" y="380" fill="${CREAM}" font-family="${FONT_SANS}" font-size="28" font-weight="500" letter-spacing="2" opacity="0.6">${escapeXml(label || "")}</text>
  `
      : ""
  }

  <!-- Main text -->
  <g>
    ${textElements}
  </g>

  <!-- Brand watermark -->
  <text x="80" y="${height - 60}" fill="${CREAM}" font-family="${FONT_SANS}" font-size="22" font-weight="500" letter-spacing="4" opacity="0.4">@${brandName.toUpperCase()}</text>
</svg>`;
}

// ============================================================================
// VARIANT 3: Quote Card
// Editorial style with pull quote treatment
// ============================================================================
function generateQuoteCardSVG(options: VariantGeneratorOptions): string {
  const { text, brandName, secondaryColor } = options;

  const width = 1080;
  const height = 1350;
  const lines = wrapText(text, 24);
  const fontSize = Math.min(64, Math.floor(750 / Math.max(lines.length, 3)));
  const lineHeight = fontSize * 1.5;
  const textBlockHeight = lines.length * lineHeight;
  const startY = (height - textBlockHeight) / 2;

  const textElements = lines
    .map((line, i) => {
      const y = startY + i * lineHeight;
      return `<text x="120" y="${y}" fill="${DARK}" font-family="${FONT_SANS}" font-size="${fontSize}" font-style="italic" font-weight="400">${escapeXml(line)}</text>`;
    })
    .join("\n    ");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <!-- Background -->
  <rect width="${width}" height="${height}" fill="${CREAM}"/>

  <!-- Large quotation mark -->
  <text x="80" y="280" fill="${secondaryColor}" font-family="${FONT_SANS}" font-size="400" opacity="0.15">"</text>

  <!-- Left accent bar -->
  <rect x="80" y="${startY - 40}" width="4" height="${textBlockHeight + 80}" fill="${secondaryColor}"/>

  <!-- Main text -->
  <g>
    ${textElements}
  </g>

  <!-- Brand footer -->
  <g transform="translate(80, ${height - 80})">
    <rect width="60" height="3" fill="${secondaryColor}"/>
    <text x="0" y="40" fill="${DARK}" font-family="${FONT_SANS}" font-size="20" font-weight="600" letter-spacing="2" opacity="0.6">@${brandName.toUpperCase()}</text>
  </g>
</svg>`;
}

// ============================================================================
// VARIANT 4: Split Card
// Two-tone with dramatic contrast
// ============================================================================
function generateSplitCardSVG(
  options: VariantGeneratorOptions & { headline?: string }
): string {
  const { text, headline, brandName, tertiaryColor } = options;

  const width = 1080;
  const height = 1350;
  const splitPoint = 500;

  const bodyLines = wrapText(text, 32);
  const bodyFontSize = 42;
  const bodyLineHeight = bodyFontSize * 1.5;

  const bodyTextElements = bodyLines
    .map((line, i) => {
      const y = splitPoint + 120 + i * bodyLineHeight;
      return `<text x="80" y="${y}" fill="${CREAM}" font-family="${FONT_SANS}" font-size="${bodyFontSize}" font-weight="400">${escapeXml(line)}</text>`;
    })
    .join("\n    ");

  const headlineLines = headline ? wrapText(headline, 18) : [];
  const headlineFontSize = 72;
  const headlineLineHeight = headlineFontSize * 1.2;

  const headlineTextElements = headlineLines
    .map((line, i) => {
      const y = 180 + i * headlineLineHeight;
      return `<text x="80" y="${y}" fill="${DARK}" font-family="${FONT_SANS}" font-size="${headlineFontSize}" font-weight="400" letter-spacing="-2">${escapeXml(line)}</text>`;
    })
    .join("\n    ");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <!-- Top section - cream -->
  <rect width="${width}" height="${splitPoint}" fill="${CREAM}"/>

  <!-- Bottom section - dark -->
  <rect y="${splitPoint}" width="${width}" height="${height - splitPoint}" fill="${DARK}"/>

  <!-- Accent line at split -->
  <rect y="${splitPoint - 4}" width="${width}" height="8" fill="${tertiaryColor}"/>

  <!-- Headline in top section -->
  <g>
    ${headlineTextElements}
  </g>

  <!-- Body text in bottom section -->
  <g>
    ${bodyTextElements}
  </g>

  <!-- Brand mark -->
  <g transform="translate(80, ${height - 70})">
    <circle cx="12" cy="-5" r="6" fill="${tertiaryColor}"/>
    <text x="30" y="0" fill="${CREAM}" font-family="${FONT_SANS}" font-size="22" font-weight="500" letter-spacing="2" opacity="0.7">@${brandName.toUpperCase()}</text>
  </g>
</svg>`;
}

// ============================================================================
// VARIANT 5: Insight Card
// Clean with subtle geometric accents
// ============================================================================
function generateInsightCardSVG(
  options: VariantGeneratorOptions & { category?: string }
): string {
  const { text, category, brandName, primaryColor, secondaryColor } = options;

  const width = 1080;
  const height = 1350;
  const lines = wrapText(text, 28);
  const fontSize = Math.min(60, Math.floor(800 / Math.max(lines.length, 3)));
  const lineHeight = fontSize * 1.45;
  const textBlockHeight = lines.length * lineHeight;
  const startY = (height - textBlockHeight) / 2 + fontSize * 0.3;

  const textElements = lines
    .map((line, i) => {
      const y = startY + i * lineHeight;
      return `<text x="${width / 2}" y="${y}" text-anchor="middle" fill="${DARK}" font-family="${FONT_SANS}" font-size="${fontSize}" font-weight="500" letter-spacing="-0.5">${escapeXml(line)}</text>`;
    })
    .join("\n    ");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <!-- Background -->
  <rect width="${width}" height="${height}" fill="${CREAM}"/>

  <!-- Corner geometric accents -->
  <polygon points="0,0 180,0 0,180" fill="${primaryColor}" opacity="0.08"/>
  <polygon points="${width},${height} ${width - 180},${height} ${width},${height - 180}" fill="${secondaryColor}" opacity="0.08"/>

  <!-- Category label -->
  ${
    category
      ? `
  <g transform="translate(${width / 2}, 120)">
    <rect x="-80" y="-25" width="160" height="36" rx="18" fill="${DARK}" opacity="0.08"/>
    <text x="0" y="2" text-anchor="middle" fill="${DARK}" font-family="${FONT_SANS}" font-size="16" font-weight="600" letter-spacing="2">${escapeXml(category.toUpperCase())}</text>
  </g>
  `
      : ""
  }

  <!-- Main text -->
  <g>
    ${textElements}
  </g>

  <!-- Bottom brand -->
  <g transform="translate(${width / 2}, ${height - 80})">
    <rect x="-30" y="-30" width="60" height="3" fill="${primaryColor}"/>
    <text x="0" y="20" text-anchor="middle" fill="${DARK}" font-family="${FONT_SANS}" font-size="20" font-weight="500" letter-spacing="3" opacity="0.5">@${brandName.toUpperCase()}</text>
  </g>
</svg>`;
}

// ============================================================================
// VARIANT 6: Bold Statement
// High contrast, commanding presence
// ============================================================================
function generateBoldStatementSVG(options: VariantGeneratorOptions): string {
  const { text, brandName, tertiaryColor } = options;

  const width = 1080;
  const height = 1350;
  const lines = wrapText(text, 20);
  const fontSize = Math.min(84, Math.floor(900 / Math.max(lines.length, 3)));
  const lineHeight = fontSize * 1.2;
  const textBlockHeight = lines.length * lineHeight;
  const startY = (height - textBlockHeight) / 2 + fontSize * 0.3;

  const textElements = lines
    .map((line, i) => {
      const y = startY + i * lineHeight;
      return `<text x="${width / 2}" y="${y}" text-anchor="middle" fill="${CREAM}" font-family="${FONT_SANS}" font-size="${fontSize}" font-weight="700" letter-spacing="-2">${escapeXml(line)}</text>`;
    })
    .join("\n    ");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <!-- Background -->
  <rect width="${width}" height="${height}" fill="${DARK}"/>

  <!-- Subtle texture overlay -->
  <defs>
    <filter id="noise">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="4" result="noise"/>
      <feColorMatrix type="saturate" values="0"/>
      <feBlend in="SourceGraphic" in2="noise" mode="multiply"/>
    </filter>
  </defs>
  <rect width="${width}" height="${height}" fill="${CREAM}" opacity="0.02" filter="url(#noise)"/>

  <!-- Accent frame corners -->
  <path d="M 60 60 L 60 160 M 60 60 L 160 60" stroke="${tertiaryColor}" stroke-width="4" fill="none"/>
  <path d="M ${width - 60} ${height - 60} L ${width - 60} ${height - 160} M ${width - 60} ${height - 60} L ${width - 160} ${height - 60}" stroke="${tertiaryColor}" stroke-width="4" fill="none"/>

  <!-- Main text -->
  <g>
    ${textElements}
  </g>

  <!-- Brand watermark -->
  <text x="${width / 2}" y="${height - 60}" text-anchor="middle" fill="${CREAM}" font-family="${FONT_SANS}" font-size="24" font-weight="500" letter-spacing="4" opacity="0.4">@${brandName.toUpperCase()}</text>
</svg>`;
}

// ============================================================================
// VARIANT 7: List Card
// For tips, steps, or bullet points
// ============================================================================
function generateListCardSVG(
  options: VariantGeneratorOptions & { items: string[]; title?: string }
): string {
  const { items, title, brandName, primaryColor } = options;

  const width = 1080;
  const height = 1350;
  const itemFontSize = 44;
  const itemLineHeight = itemFontSize * 2.2;
  const startY = title ? 320 : 250;

  const itemElements = items
    .slice(0, 5) // Max 5 items
    .map((item, i) => {
      const y = startY + i * itemLineHeight;
      const wrappedItem = wrapText(item, 32);
      return `
      <g transform="translate(80, ${y})">
        <circle cx="20" cy="-${itemFontSize * 0.35}" r="8" fill="${primaryColor}"/>
        ${wrappedItem
          .map(
            (line, j) =>
              `<text x="60" y="${j * (itemFontSize * 1.3)}" fill="${DARK}" font-family="${FONT_SANS}" font-size="${itemFontSize}" font-weight="400">${escapeXml(line)}</text>`
          )
          .join("")}
      </g>`;
    })
    .join("\n    ");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <!-- Background -->
  <rect width="${width}" height="${height}" fill="${CREAM}"/>

  <!-- Top accent -->
  <rect x="80" y="80" width="80" height="6" fill="${primaryColor}"/>

  <!-- Title -->
  ${title ? `<text x="80" y="180" fill="${DARK}" font-family="${FONT_SANS}" font-size="56" font-weight="400" letter-spacing="-1">${escapeXml(title)}</text>` : ""}

  <!-- List items -->
  <g>
    ${itemElements}
  </g>

  <!-- Brand footer -->
  <text x="80" y="${height - 60}" fill="${DARK}" font-family="${FONT_SANS}" font-size="22" font-weight="500" letter-spacing="3" opacity="0.5">@${brandName.toUpperCase()}</text>
</svg>`;
}

// ============================================================================
// Main Card Generation Function
// ============================================================================

/**
 * Generate an SVG card with the specified variant
 * Uses heading/subheading provided by LLM (no auto-detection)
 */
function generateCardSVGByVariant(
  content: TextCardContent,
  options: TextCardOptions
): string {
  const { heading, subheading } = options;
  const displayText = subheading ? `${heading}\n${subheading}` : heading;

  switch (content.variant) {
    case "data-card":
      return generateDataCardSVG({
        ...options,
        text: displayText,
        stat: content.stat,
        label: content.label,
      });

    case "quote":
      return generateQuoteCardSVG({
        ...options,
        text: content.text,
      });

    case "split":
      return generateSplitCardSVG({
        ...options,
        text: content.text,
        headline: content.headline,
      });

    case "insight":
      return generateInsightCardSVG({
        ...options,
        text: content.text,
        category: content.category,
      });

    case "bold-statement":
      return generateBoldStatementSVG({
        ...options,
        text: content.text,
      });

    case "list":
      return generateListCardSVG({
        ...options,
        text: displayText,
        items: content.items,
        title: content.title,
      });

    case "clean-authority":
      return generateCleanAuthoritySVG({
        ...options,
        text: content.text,
      });

    default:
      // Fallback for exhaustiveness check, though discriminated unions should cover it
      return generateCleanAuthoritySVG({
        ...options,
        text: displayText,
      });
  }
}

// ============================================================================
// Generate and Upload Text Card
// ============================================================================

/**
 * Generate a text card SVG and upload to R2
 * Uses explicit variant and heading/subheading from LLM (no auto-detection)
 * Uses brand colors from database configuration
 */
export async function generateTextCard(
  caption: string,
  postId: string,
  content: TextCardContent
): Promise<GeneratedTextCard> {
  // Fetch brand config for colors and name
  const brandConfig = await getBrandConfig();

  // Extract common fields for TextCardOptions needed for colors/branding
  // The actual text content is handled inside generateCardSVGByVariant based on content type
  const options: TextCardOptions = {
    caption,
    heading: "", // Not used directly, content specific fields are used
    brandName: brandConfig.name,
    primaryColor: brandConfig.primaryColor,
    secondaryColor: brandConfig.secondaryColor,
    tertiaryColor: brandConfig.tertiaryColor,
  };

  const svg = generateCardSVGByVariant(content, options);

  // Generate a unique key
  const timestamp = Date.now();
  const key = `posts/${timestamp}-${postId}-card.svg`;

  // Upload to R2
  await env.BUCKET.put(key, svg, {
    httpMetadata: {
      contentType: "image/svg+xml",
    },
  });

  // Construct the public URL using R2 custom domain
  const publicUrl = `${env.CDN_URL}/${key}`;

  return {
    url: publicUrl,
    key,
  };
}
