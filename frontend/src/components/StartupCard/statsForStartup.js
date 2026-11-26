/**
 * Picks the three stats that matter for a listing kind, so each page doesn't
 * re-derive them. Marketplace listings are about money; collaboration
 * listings are about the team you'd be joining.
 *
 * Lives outside StartupCard.jsx because exporting a non-component from a
 * component file disables React Fast Refresh for that module.
 */
/* Stage names are long and a stat column is roughly a third of a card, so
   the full strings truncated to "Product-Mark…" and "Fundraising St…".
   These are the forms the audience already uses in conversation. */
const SHORT_PHASE = {
  "Idea Stage": "Idea",
  "Pre-MVP": "Pre-MVP",
  "MVP Built": "MVP built",
  "Early Traction": "Early traction",
  "Product-Market Fit": "PMF",
  "Growth Stage": "Growth",
  "Fundraising Stage": "Fundraising",
};

function shortPhase(phase) {
  if (!phase) return phase;
  return SHORT_PHASE[String(phase).trim()] || phase;
}

export default function statsForStartup(startup) {
  if (startup?.type === "marketplace") {
    return [
      { label: "Revenue", value: startup.revenue },
      { label: "Profit", value: startup.profit },
      { label: "Asking price", value: startup.asking_price },
    ];
  }
  return [
    { label: "Industry", value: startup?.field },
    { label: "Stage", value: shortPhase(startup?.phase) },
    { label: "Team size", value: startup?.team_size },
  ];
}
