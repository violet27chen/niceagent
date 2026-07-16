// Curated @lobehub/icons brand-icon registry.
// Only the icons actually used in data/links.json are imported, so esbuild
// tree-shakes the rest and keeps the client bundle small.
// A tool whose `icon` is empty ("") or not in this map renders NO icon
// (per the "logo-only, no emoji, no placeholder" decision).
import {
  Cursor, Github, Anthropic, Replit, Cline, OpenAI, Google, Gemini, Perplexity,
  Poe, Moonshot, DeepSeek, Tencent, Midjourney, Stability, Flux, Adobe, Ideogram,
  Recraft, Runway, Pika, Kling, Luma, Haiper, Microsoft, Notion
} from '@lobehub/icons';

export const BRAND_ICONS = {
  Cursor, Github, Anthropic, Replit, Cline, OpenAI, Google, Gemini, Perplexity,
  Poe, Moonshot, DeepSeek, Tencent, Midjourney, Stability, Flux, Adobe, Ideogram,
  Recraft, Runway, Pika, Kling, Luma, Haiper, Microsoft, Notion
};
