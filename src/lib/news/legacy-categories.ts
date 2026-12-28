/**
 * Old V2 category URLs -> V3 destinations (mirrors public.category_legacy_map in migration 001).
 * Ambiguous legacy categories send readers to the safe top-level section instead of guessing a subcategory.
 */
const MAP: Record<string, string> = {
  ai: "artificial-intelligence-machine-learning",
  "quantum-computing": "technology",
  robotics: "robotics-automation",
  cybersecurity: "cybersecurity-privacy",
  startups: "startups-technology-innovation",
  "crypto-blockchain": "blockchain-web-technologies",
  "gadgets-hardware": "consumer-technology-devices",
  "semiconductors-chips": "semiconductors-computer-hardware",
  "software-apps": "software-applications-v3",
  "internet-telecom": "internet-connectivity",
  space: "space-astronomy",
  "climate-environment": "climate-environmental-science",
  "health-medicine": "medicine-health-research",
  energy: "energy-sustainability-research",
  physics: "physics-quantum-science",
  biology: "biology-genetics",
  music: "music-v3",
  "film-tv": "film-television",
  "art-design": "art-design-v3",
  "internet-culture": "digital-culture-internet-trends",
  books: "books-literature",
  "consoles-pc": "gaming",
  "mobile-gaming": "mobile-gaming-v3",
  esports: "esports-competitive-gaming",
  "game-releases": "game-releases-updates",
  "indie-games": "gaming",
};

/** Redirects stay OFF until the owner approves the story remap (migration 002); old category pages keep working meanwhile. */
const REDIRECTS_ENABLED = false;
export const legacyCategoryTarget = (slug: string): string | null => (REDIRECTS_ENABLED ? MAP[slug] ?? null : null);
