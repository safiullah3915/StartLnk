/**
 * Turns a stored slug into a human label.
 *
 * Plain title-casing mangles the vocabulary this product is full of —
 * "saas" became "Saas", "ai" became "Ai", "ar-vr" became "Ar Vr". Those are
 * the terms the audience uses daily, so getting them wrong is conspicuous.
 * Anything not in the overrides map falls back to title case.
 */

const OVERRIDES = {
  "saas": "SaaS",
  "ai": "AI",
  "ai/ml": "AI/ML",
  "machine-learning": "Machine learning",
  "mlops": "MLOps",
  "ar-vr": "AR/VR",
  "ui/ux": "UI/UX",
  "ui-design": "UI design",
  "ux": "UX",
  "b2b": "B2B",
  "b2c": "B2C",
  "api-first": "API-first",
  "seo": "SEO",
  "ios": "iOS",
  "javascript": "JavaScript",
  "node.js": "Node.js",
  "css": "CSS",
  "html": "HTML",
  "sql": "SQL",
  "nft": "NFT",
  "web3": "Web3",
  "edtech": "EdTech",
  "fintech": "Fintech",
  "healthtech": "HealthTech",
  "legaltech": "LegalTech",
  "ecommerce": "E-commerce",
  "e-commerce": "E-commerce",
  "arr": "ARR",
  "ebitda": "EBITDA",
  "devtools": "Devtools",
  "real_estate": "Real estate",
  "pre-seed": "Pre-seed",
  "post-seed": "Post-seed",
  "series-a": "Series A",
  "series-b": "Series B",
  "mvp": "MVP",
  "crm": "CRM",
  "bd": "BD",
  // Hyphenated compounds that must keep their hyphen when split would
  // otherwise read as two words ("Co founder", "Part time role").
  "co-founder": "Co-founder",
  "co-founder-seat": "Co-founder seat",
  "full-time": "Full-time",
  "part-time": "Part-time",
  "full-time-role": "Full-time role",
  "part-time-role": "Part-time role",
  "freelance-project": "Freelance project",
  "just-exploring": "Just exploring",
  "operations-help": "Operations help",
  "growth-marketing": "Growth marketing",
  "social-impact": "Social impact",
  "market-network": "Market network",
  "open-source": "Open source",
  "community-led": "Community led",
  "product-management": "Product management",
  "data-science": "Data science",
  "cloud-architecture": "Cloud architecture",
  "content-writing": "Content writing",
  "data-analysis": "Data analysis",
};

export default function formatLabel(value) {
  if (value === null || value === undefined) return "";
  const raw = String(value).trim();
  const key = raw.toLowerCase();

  if (OVERRIDES[key]) return OVERRIDES[key];

  // Sentence case rather than Title Case: "Creator economy", not
  // "Creator Economy". Reads as prose instead of as a menu label.
  // Hyphens become spaces only after the overrides are checked, so
  // "pre-seed" and "api-first" keep theirs while "creator-economy" splits.
  const words = raw.replace(/[_-]/g, " ").split(/\s+/);
  return words
    .map((word, i) => {
      const lower = word.toLowerCase();
      if (OVERRIDES[lower]) return OVERRIDES[lower];
      if (i === 0) return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      return lower;
    })
    .join(" ");
}
