/* ============================================================================
   Extended onboarding — high-signal questions
   ----------------------------------------------------------------------------
   WHY THESE QUESTIONS EXIST

   The six original questions all ask a variant of "what are you interested
   in?" — categories, industries, tags, stages, engagement types and
   preferred skills. None of them record who the person is or what they can
   actually give a startup, which is what a matching engine needs.

   Published field-level data from Y Combinator's co-founder matching (16k+
   profiles) shows the attributes that actually drive matches are: technical
   status, discipline (Engineering / Product / Design / Sales & Marketing /
   Operations), weekly time commitment, location, and idea stage. 79% of
   founders care about time commitment, 68% of observed matches pair a
   technical person with a non-technical one, and 73% pair someone who has an
   idea with someone who doesn't.

   Note the difference between the existing `preferred_skills` (skills a
   person wants to WORK WITH) and `skills_offered` below (skills they HAVE).
   The platform currently only stores the former, so it cannot distinguish a
   senior backend engineer from a student who finds backend interesting.

   ----------------------------------------------------------------------------
   WHY IT IS BEHIND A FLAG

   `UserOnboardingPreferences` has only the six original list columns plus an
   investor-only JSON blob, and `UserOnboardingPreferencesSerializer` declares
   an explicit `fields` tuple. Django REST Framework silently DISCARDS unknown
   keys rather than erroring — so shipping these questions before the backend
   can store them would mean users answer them and the answers vanish.

   Turn this on only after applying the migration in
   docs/onboarding-backend-diff.md. Until then the flow renders exactly the
   six original questions, in the new design.
   ========================================================================= */

export const ENABLE_EXTENDED_ONBOARDING = false;

/** Keys this module owns. Used to strip them from the payload when the flag
 *  is off, so nothing extra is ever sent to an endpoint that would drop it. */
export const EXTENDED_KEYS = [
  "primary_discipline",
  "skills_offered",
  "weekly_availability",
  "location",
  "open_to_remote",
  "venture_status",
  "looking_for",
];

export const EXTENDED_DEFAULTS = {
  primary_discipline: "",
  skills_offered: [],
  weekly_availability: "",
  location: "",
  open_to_remote: true,
  venture_status: "",
  looking_for: [],
};

/* YC's five discipline buckets. "Other" is kept so nobody is forced to
   mis-file themselves, which produces worse data than an honest catch-all. */
export const DISCIPLINES = [
  {
    value: "engineering",
    label: "Engineering",
    hint: "Backend, frontend, mobile, data, infra",
  },
  {
    value: "product",
    label: "Product",
    hint: "Research, specs, roadmap, analytics",
  },
  {
    value: "design",
    label: "Design",
    hint: "UI, UX, brand, motion",
  },
  {
    value: "sales_marketing",
    label: "Sales & marketing",
    hint: "Growth, content, partnerships, BD",
  },
  {
    value: "operations",
    label: "Operations",
    hint: "Finance, legal, hiring, logistics",
  },
  {
    value: "other",
    label: "Something else",
    hint: "Tell us with your skills below",
  },
];

/* The three buckets YC uses. Hours are stated because "part-time" means
   wildly different things to a student and to someone with a day job. */
export const AVAILABILITY = [
  {
    value: "full_time",
    label: "Full-time",
    hint: "40+ hours a week",
  },
  {
    value: "part_time",
    label: "Part-time",
    hint: "20–40 hours a week",
  },
  {
    value: "light",
    label: "Evenings and weekends",
    hint: "Under 20 hours a week",
  },
];

/* Entrepreneurs: where the venture actually is. Deliberately separate from
   the existing `preferred_startup_stages`, which records the stages a person
   wants to join — not the stage they are at. */
export const VENTURE_STATUS = [
  { value: "exploring", label: "Still exploring", hint: "No fixed idea yet" },
  { value: "have_idea", label: "Have an idea", hint: "Not built anything yet" },
  { value: "building", label: "Building an MVP", hint: "Code or designs exist" },
  { value: "launched", label: "Launched", hint: "Real users are on it" },
  { value: "raising", label: "Raising", hint: "Talking to investors" },
];

export const FOUNDER_NEEDS = [
  "co-founder",
  "engineers",
  "designer",
  "growth-marketing",
  "operations-help",
  "funding",
  "advisors",
];

/* Students and professionals: what they actually want out of the platform.
   Without this, a student browsing for an internship and one looking for a
   co-founder seat look identical to the recommender. */
export const SEEKING = [
  "internship",
  "part-time-role",
  "full-time-role",
  "co-founder-seat",
  "freelance-project",
  "just-exploring",
];

export const SKILL_OFFER_SUGGESTIONS = [
  "python",
  "javascript",
  "react",
  "node.js",
  "flutter",
  "django",
  "ui-design",
  "figma",
  "product-management",
  "data-analysis",
  "machine-learning",
  "content-writing",
  "seo",
  "sales",
  "fundraising",
];

/**
 * Strips the extended answers out of a payload when the flag is off.
 * Keeping this in one place means the submit handler cannot accidentally
 * leak a field the backend would silently drop.
 */
export function withExtendedFields(basePayload, extended) {
  if (!ENABLE_EXTENDED_ONBOARDING) return basePayload;
  return { ...basePayload, ...extended };
}
