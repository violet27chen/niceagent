// Curated @lobehub/icons brand-icon registry.
// Only the icons actually used in data/links.json are imported, so esbuild
// tree-shakes the rest and keeps the client bundle small.
// Any tool whose `icon` is not in this map falls back to its emoji.
import {
  Cursor, Github, Anthropic, Replit, Cline, OpenAI, Google, Perplexity,
  Poe, Moonshot, DeepSeek, Tencent, Midjourney, Adobe, Ideogram, Recraft,
  Runway, Pika, Kling, Luma, Haiper, Microsoft, Notion
} from '@lobehub/icons';

export const BRAND_ICONS = {
  Cursor, Github, Anthropic, Replit, Cline, OpenAI, Google, Perplexity,
  Poe, Moonshot, DeepSeek, Tencent, Midjourney, Adobe, Ideogram, Recraft,
  Runway, Pika, Kling, Luma, Haiper, Microsoft, Notion
};
