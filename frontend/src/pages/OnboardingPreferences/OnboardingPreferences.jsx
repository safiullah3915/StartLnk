import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { recommendationAPI } from "../../utils/apiServices";
import { useAuth } from "../../contexts/AuthContext";
import { INVESTOR_DEFAULTS, INVESTOR_SECTIONS } from "./investorQuestions";
import WizardLayout from "../../components/layout/WizardLayout";
import { Button, Chip, ChipInput, Input, OptionCard } from "../../components/ui";
import cn from "../../utils/cn";
import formatLabel from "../../utils/formatLabel";
import styles from "./OnboardingPreferences.module.css";
import {
  ENABLE_EXTENDED_ONBOARDING,
  EXTENDED_DEFAULTS,
  DISCIPLINES,
  AVAILABILITY,
  VENTURE_STATUS,
  FOUNDER_NEEDS,
  SEEKING,
  SKILL_OFFER_SUGGESTIONS,
  withExtendedFields,
} from "./onboardingConfig";

/* ─── Data constants (unchanged from the original) ───────────────────────── */
const CATEGORIES = [
  "saas", "ecommerce", "agency", "legal", "marketplace",
  "media", "platform", "real_estate", "robotics",
  "software", "web3", "crypto", "other",
];
const ENGAGEMENT_TYPES = ["full-time", "part-time", "equity", "paid"];
const INDUSTRIES = [
  "fintech", "healthcare", "edtech", "climate", "ai",
  "gaming", "mobility", "enterprise", "consumer", "creator-economy",
  "security", "biotech", "supply-chain", "ar-vr", "social-impact",
];
const TAG_SUGGESTIONS = [
  "ai", "blockchain", "mobile", "web3", "devtools", "marketplace",
  "automation", "e-commerce", "subscription", "market-network",
  "b2b", "b2c", "api-first", "open-source", "community-led",
];
const STARTUP_STAGES = [
  "idea", "pre-seed", "seed", "post-seed", "series-a",
  "series-b", "growth", "profitability", "mature",
];
const SKILL_SUGGESTIONS = [
  "python", "javascript", "react", "node.js", "go",
  "java", "swift", "kotlin", "ui/ux", "product-management",
  "data-science", "mlops", "cloud-architecture", "marketing", "sales",
];

const inputPattern = /^[a-zA-Z0-9\s&+,\-()./]+$/;

const createInvestorDefaults = () => JSON.parse(JSON.stringify(INVESTOR_DEFAULTS));

/* ─── Question block ─────────────────────────────────────────────────────── */

function Question({ title, note, optional, error, count, children }) {
  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <h2 className={styles.sectionTitle}>
          {title}
          {optional && <span className={styles.optional}>optional</span>}
        </h2>
        {note && <p className={styles.sectionNote}>{note}</p>}
      </div>

      {children}

      {error && (
        <span className={styles.error} role="alert">
          {error}
        </span>
      )}
      {!error && count > 0 && (
        <span className={styles.count}>{count} selected</span>
      )}
    </section>
  );
}

/* ─── Main component ─────────────────────────────────────────────────────── */

const OnboardingPreferences = () => {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const isInvestor = user?.role === "investor";
  const isEntrepreneur = user?.role === "entrepreneur";

  const [step, setStep] = useState(1);
  const [direction, setDir] = useState("forward");
  const [loading, setLoading] = useState(false);

  /* With the extended questions on there is a leading "about you" step.
     With the flag off the flow is exactly the original three steps. */
  const TOTAL_STEPS = isInvestor ? 1 : ENABLE_EXTENDED_ONBOARDING ? 4 : 3;
  const offset = ENABLE_EXTENDED_ONBOARDING ? 1 : 0;

  const [preferences, setPreferences] = useState({
    selected_categories: [],
    selected_fields: [],
    selected_tags: [],
    preferred_startup_stages: [],
    preferred_engagement_types: [],
    preferred_skills: [],
  });
  const [extended, setExtended] = useState(() => ({ ...EXTENDED_DEFAULTS }));
  const [investorPreferences, setInvestorPreferences] = useState(createInvestorDefaults);

  // Custom-add inputs
  const [newField, setNewField] = useState("");
  const [newTag, setNewTag] = useState("");
  const [newStage, setNewStage] = useState("");
  const [newSkill, setNewSkill] = useState("");
  const [newOffered, setNewOffered] = useState("");

  // Errors per step
  const [errors, setErrors] = useState({});
  const [inputErrors, setInputErrors] = useState({});
  const [investorErrors, setInvestorErrors] = useState({});

  /* ── Load existing preferences ── */
  useEffect(() => {
    recommendationAPI
      .getOnboardingPreferences()
      .then((res) => {
        if (!res.data) return;

        setPreferences({
          selected_categories: res.data.selected_categories || [],
          selected_fields: res.data.selected_fields || [],
          selected_tags: res.data.selected_tags || [],
          preferred_startup_stages: res.data.preferred_startup_stages || [],
          preferred_engagement_types: res.data.preferred_engagement_types || [],
          preferred_skills: res.data.preferred_skills || [],
        });

        if (ENABLE_EXTENDED_ONBOARDING) {
          setExtended((prev) => ({
            ...prev,
            primary_discipline: res.data.primary_discipline || prev.primary_discipline,
            skills_offered: res.data.skills_offered || prev.skills_offered,
            weekly_availability: res.data.weekly_availability || prev.weekly_availability,
            location: res.data.location || prev.location,
            open_to_remote:
              typeof res.data.open_to_remote === "boolean"
                ? res.data.open_to_remote
                : prev.open_to_remote,
            venture_status: res.data.venture_status || prev.venture_status,
            looking_for: res.data.looking_for || prev.looking_for,
          }));
        }

        if (res.data.investor_profile) {
          setInvestorPreferences(() => {
            const base = createInvestorDefaults();
            const inc = res.data.investor_profile;
            return {
              ...base,
              ...inc,
              check_size: { ...base.check_size, ...(inc.check_size || {}) },
              target_ownership: { ...base.target_ownership, ...(inc.target_ownership || {}) },
              valuation_caps: { ...base.valuation_caps, ...(inc.valuation_caps || {}) },
              traction: { ...base.traction, ...(inc.traction || {}) },
            };
          });
        }
      })
      .catch(() => {
        /* No saved preferences yet — first run. */
      });
  }, []);

  /* ── Helpers ── */
  const toggle = (field, value) => {
    setPreferences((prev) => {
      const cur = prev[field] || [];
      return {
        ...prev,
        [field]: cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value],
      };
    });
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const toggleExtended = (field, value) => {
    setExtended((prev) => {
      const cur = prev[field] || [];
      return {
        ...prev,
        [field]: cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value],
      };
    });
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const setExtendedValue = (field, value) => {
    setExtended((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validateInput = (field, value) => {
    if (!value.trim()) {
      setInputErrors((p) => ({ ...p, [field]: "Cannot be empty." }));
      return false;
    }
    if (!inputPattern.test(value.trim())) {
      setInputErrors((p) => ({
        ...p,
        [field]: "Only letters, numbers and basic symbols are allowed.",
      }));
      return false;
    }
    setInputErrors((p) => ({ ...p, [field]: undefined }));
    return true;
  };

  const addItem = (field, value, setter) => {
    if (!validateInput(field, value)) return;
    const v = value.trim();
    if (!preferences[field].includes(v)) {
      setPreferences((prev) => ({ ...prev, [field]: [...prev[field], v] }));
      setErrors((prev) => ({ ...prev, [field]: undefined }));
      setter("");
    }
  };

  const addExtendedItem = (field, value, setter) => {
    if (!validateInput(field, value)) return;
    const v = value.trim();
    if (!extended[field].includes(v)) {
      setExtended((prev) => ({ ...prev, [field]: [...prev[field], v] }));
      setErrors((prev) => ({ ...prev, [field]: undefined }));
      setter("");
    }
  };

  /* ── Per-step validation ──────────────────────────────────────────────
     Step numbers shift by one when the extended flow is on, so validation
     works off the logical step rather than the displayed number.

     The final step is intentionally NOT validated: those questions are
     refinements, and research on onboarding forms is consistent that
     mandatory low-value fields cost completions and attract junk answers. */
  const validateStep = (s) => {
    const e = {};
    const logical = s - offset;

    if (ENABLE_EXTENDED_ONBOARDING && s === 1) {
      if (!extended.primary_discipline) e.primary_discipline = "Pick the closest one.";
      if (!extended.weekly_availability) e.weekly_availability = "Pick your availability.";
      if (!extended.skills_offered.length)
        e.skills_offered = "Add at least one thing you can do.";
      return e;
    }

    if (logical === 1) {
      if (!preferences.selected_categories.length)
        e.selected_categories = "Select at least one category.";
      if (!preferences.selected_fields.length)
        e.selected_fields = "Add at least one industry or field.";
    }
    if (logical === 2) {
      if (!preferences.preferred_startup_stages.length)
        e.preferred_startup_stages = "Add at least one startup stage.";
      if (!preferences.selected_tags.length)
        e.selected_tags = "Add at least one market tag.";
    }
    return e;
  };

  /* ── Navigation ── */
  const goNext = () => {
    const e = validateStep(step);
    if (Object.keys(e).length) {
      setErrors(e);
      return;
    }
    setErrors({});
    setDir("forward");
    setStep((s) => s + 1);
  };

  const goBack = () => {
    setErrors({});
    setDir("back");
    setStep((s) => s - 1);
  };

  /* ── Submit ── */
  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    let validationErrors = {};

    if (isInvestor) {
      // Investor validation — unchanged from the original.
      const KEY_VALUE_FIELD_MAP = {
        valuation_caps: ["post_money_max", "revenue_multiple_cap", "ebitda_multiple_cap"],
        traction: ["arr_min", "revenue_min", "users_min", "growth_min_pct"],
      };
      const hasValue = (v) => v !== null && v !== undefined && String(v).trim().length > 0;

      INVESTOR_SECTIONS.forEach((section) => {
        if (!section.required) return;
        const value = investorPreferences[section.id];
        if (section.type === "textarea" && !hasValue(value))
          validationErrors[section.id] = "Required.";
        else if (section.type === "chips" && (!Array.isArray(value) || !value.length))
          validationErrors[section.id] = "Select at least one.";
        else if (
          section.type === "range" &&
          (!hasValue(value?.min) || !hasValue(value?.max) || !hasValue(value?.currency))
        )
          validationErrors[section.id] = "Provide min, max, and currency.";
        else if (
          section.type === "range-percentage" &&
          (!hasValue(value?.min_pct) || !hasValue(value?.max_pct))
        )
          validationErrors[section.id] = "Provide both percentages.";
        else if (section.type === "key-value") {
          const rk = KEY_VALUE_FIELD_MAP[section.id] || [];
          if (rk.find((k) => !hasValue(value?.[k])))
            validationErrors[section.id] = "Fill all fields.";
        } else if (section.type === "select" && !hasValue(value))
          validationErrors[section.id] = "Choose an option.";
        else if (
          !["textarea", "chips", "range", "range-percentage", "key-value", "select"].includes(
            section.type
          ) &&
          !hasValue(value)
        )
          validationErrors[section.id] = "Required.";
      });
      setInvestorErrors(validationErrors);
    } else {
      // Re-check every required step, not just the last one — someone can
      // reach the end having emptied an earlier step by navigating back.
      // The final step is the optional one, so it is excluded.
      for (let s = 1; s < TOTAL_STEPS; s += 1) {
        validationErrors = { ...validationErrors, ...validateStep(s) };
      }
      setErrors(validationErrors);

      // Send them back to the first step that still has a problem, otherwise
      // the errors would sit on a screen they cannot see.
      if (Object.keys(validationErrors).length) {
        for (let s = 1; s < TOTAL_STEPS; s += 1) {
          if (Object.keys(validateStep(s)).length) {
            setDir("back");
            setStep(s);
            break;
          }
        }
      }
    }

    if (Object.keys(validationErrors).length) return;

    setLoading(true);
    try {
      const payload = withExtendedFields(
        {
          onboarding_completed: true,
          ...(isInvestor ? {} : preferences),
          ...(isInvestor ? { investor_preferences: investorPreferences } : {}),
        },
        isInvestor ? {} : extended
      );

      await recommendationAPI.saveOnboardingPreferences(payload);

      // Update global auth state so ProtectedRoute allows access
      updateUser({ onboarding_completed: true });

      navigate("/search");
    } catch (err) {
      console.error("Error saving preferences:", err);
      // The original used window.alert here, which is unstyled and blocking.
      toast.error("We couldn't save your preferences. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  /* ─── Investor flow — single step ───────────────────────────────────── */
  if (isInvestor) {
    return (
      <WizardLayout
        step={1}
        totalSteps={1}
        eyebrow="Investor profile"
        title="Dial in your investment thesis"
        subtitle="Founders only see the right investors when we understand your thesis, check size, and how you help companies win."
        footer={
          <>
            <span />
            <Button onClick={handleSubmit} loading={loading} size="lg">
              Save preferences
            </Button>
          </>
        }
      >
        <div className={styles.sections}>
          {INVESTOR_SECTIONS.map((section) => (
            <InvestorSection
              key={section.id}
              section={section}
              investorPreferences={investorPreferences}
              setInvestorPreferences={setInvestorPreferences}
              investorErrors={investorErrors}
              setInvestorErrors={setInvestorErrors}
            />
          ))}
        </div>
      </WizardLayout>
    );
  }

  /* ─── Step content ──────────────────────────────────────────────────── */

  const STEP_COPY = {
    about: {
      title: "First, a little about you",
      subtitle:
        "These three answers do most of the matching. Everything after this is refinement.",
    },
    interests: {
      title: "What kind of startups interest you?",
      subtitle:
        "We use this to pick what shows up first when you open the app. You can change it any time.",
    },
    stage: {
      title: "How early are you willing to go?",
      subtitle:
        "Joining at the idea stage is a different decision from joining one that's raising.",
    },
    refine: {
      title: "Anything else we should match on?",
      subtitle:
        "All optional. Skip it and we'll still have plenty to work with — you can fill this in later from account settings.",
    },
  };

  const stepKey = ENABLE_EXTENDED_ONBOARDING
    ? ["about", "interests", "stage", "refine"][step - 1]
    : ["interests", "stage", "refine"][step - 1];

  const copy = STEP_COPY[stepKey];
  const isLastStep = step === TOTAL_STEPS;

  return (
    <WizardLayout
      step={step}
      totalSteps={TOTAL_STEPS}
      direction={direction}
      title={copy.title}
      subtitle={copy.subtitle}
      footer={
        <>
          {step > 1 ? (
            <Button variant="ghost" onClick={goBack} disabled={loading}>
              Back
            </Button>
          ) : (
            <span />
          )}

          {isLastStep ? (
            <Button onClick={handleSubmit} loading={loading} size="lg">
              Finish setup
            </Button>
          ) : (
            <Button onClick={goNext} size="lg">
              Continue
            </Button>
          )}
        </>
      }
    >
      <div className={styles.sections}>
        {/* ══ About you (extended flow only) ══ */}
        {stepKey === "about" && (
          <>
            <Question
              title="What do you do?"
              note="Pick the closest fit. This is the single strongest signal we have for pairing people up."
              error={errors.primary_discipline}
            >
              <div className={styles.grid}>
                {DISCIPLINES.map((d) => (
                  <OptionCard
                    key={d.value}
                    name="discipline"
                    value={d.value}
                    label={d.label}
                    hint={d.hint}
                    selected={extended.primary_discipline === d.value}
                    onChange={(v) => setExtendedValue("primary_discipline", v)}
                  />
                ))}
              </div>
            </Question>

            <Question
              title="What can you actually do?"
              note="The tools and skills you already have — not the ones you'd like to learn. Founders search on these."
              error={errors.skills_offered}
              count={extended.skills_offered.length}
            >
              <div className={styles.chips}>
                {Array.from(
                  new Set([...SKILL_OFFER_SUGGESTIONS, ...extended.skills_offered])
                ).map((s) => (
                  <Chip
                    key={s}
                    label={formatLabel(s)}
                    selected={extended.skills_offered.includes(s)}
                    onClick={() => toggleExtended("skills_offered", s)}
                  />
                ))}
              </div>
              <ChipInput
                value={newOffered}
                onChange={(e) => setNewOffered(e.target.value)}
                onAdd={() => addExtendedItem("skills_offered", newOffered, setNewOffered)}
                placeholder="Add a skill we haven't listed"
                error={inputErrors.skills_offered}
              />
            </Question>

            <Question
              title="How much time can you give?"
              note="Be honest rather than ambitious — mismatched expectations here are the most common reason early teams fall apart."
              error={errors.weekly_availability}
            >
              <div className={styles.gridTwo}>
                {AVAILABILITY.map((a) => (
                  <OptionCard
                    key={a.value}
                    name="availability"
                    value={a.value}
                    label={a.label}
                    hint={a.hint}
                    selected={extended.weekly_availability === a.value}
                    onChange={(v) => setExtendedValue("weekly_availability", v)}
                  />
                ))}
              </div>
            </Question>

            <Question
              title="Where are you based?"
              note="Used for local matches and time zones. Half of founders don't filter on it, so it never hides you from anyone."
              optional
            >
              <Input
                placeholder="e.g. Islamabad, Pakistan"
                value={extended.location}
                onChange={(e) => setExtendedValue("location", e.target.value)}
              />
            </Question>

            {isEntrepreneur ? (
              <>
                <Question
                  title="Where is your startup right now?"
                  note="Most successful pairings put someone who has an idea together with someone who doesn't."
                  optional
                >
                  <div className={styles.gridTwo}>
                    {VENTURE_STATUS.map((v) => (
                      <OptionCard
                        key={v.value}
                        name="venture"
                        value={v.value}
                        label={v.label}
                        hint={v.hint}
                        selected={extended.venture_status === v.value}
                        onChange={(val) => setExtendedValue("venture_status", val)}
                      />
                    ))}
                  </div>
                </Question>

                <Question
                  title="What do you need most?"
                  optional
                  count={extended.looking_for.length}
                >
                  <div className={styles.chips}>
                    {FOUNDER_NEEDS.map((n) => (
                      <Chip
                        key={n}
                        label={formatLabel(n)}
                        selected={extended.looking_for.includes(n)}
                        onClick={() => toggleExtended("looking_for", n)}
                      />
                    ))}
                  </div>
                </Question>
              </>
            ) : (
              <Question
                title="What are you looking for?"
                optional
                count={extended.looking_for.length}
              >
                <div className={styles.chips}>
                  {SEEKING.map((n) => (
                    <Chip
                      key={n}
                      label={formatLabel(n)}
                      selected={extended.looking_for.includes(n)}
                      onClick={() => toggleExtended("looking_for", n)}
                    />
                  ))}
                </div>
              </Question>
            )}
          </>
        )}

        {/* ══ Interests ══ */}
        {stepKey === "interests" && (
          <>
            <Question
              title="Business models"
              note="The kind of company you'd want to be part of."
              error={errors.selected_categories}
              count={preferences.selected_categories.length}
            >
              <div className={styles.chips}>
                {CATEGORIES.map((c) => (
                  <Chip
                    key={c}
                    label={formatLabel(c)}
                    selected={preferences.selected_categories.includes(c)}
                    onClick={() => toggle("selected_categories", c)}
                  />
                ))}
              </div>
            </Question>

            <Question
              title="Industries"
              note="Pick the ones you'd genuinely work in. Three or four beats ticking everything."
              error={errors.selected_fields}
              count={preferences.selected_fields.length}
            >
              <div className={styles.chips}>
                {Array.from(new Set([...INDUSTRIES, ...preferences.selected_fields])).map(
                  (f) => (
                    <Chip
                      key={f}
                      label={formatLabel(f)}
                      selected={preferences.selected_fields.includes(f)}
                      onClick={() => toggle("selected_fields", f)}
                    />
                  )
                )}
              </div>
              <ChipInput
                value={newField}
                onChange={(e) => setNewField(e.target.value)}
                onAdd={() => addItem("selected_fields", newField, setNewField)}
                placeholder="Add an industry (e.g. Fintech, Healthcare)"
                error={inputErrors.selected_fields}
              />
            </Question>
          </>
        )}

        {/* ══ Stage and market ══ */}
        {stepKey === "stage" && (
          <>
            <Question
              title="Startup stages"
              note="Earlier means more risk and more ownership; later means more structure."
              error={errors.preferred_startup_stages}
              count={preferences.preferred_startup_stages.length}
            >
              <div className={styles.chips}>
                {Array.from(
                  new Set([...STARTUP_STAGES, ...preferences.preferred_startup_stages])
                ).map((s) => (
                  <Chip
                    key={s}
                    label={formatLabel(s)}
                    selected={preferences.preferred_startup_stages.includes(s)}
                    onClick={() => toggle("preferred_startup_stages", s)}
                  />
                ))}
              </div>
              <ChipInput
                value={newStage}
                onChange={(e) => setNewStage(e.target.value)}
                onAdd={() => addItem("preferred_startup_stages", newStage, setNewStage)}
                placeholder="Add a stage"
                error={inputErrors.preferred_startup_stages}
              />
            </Question>

            <Question
              title="Market tags"
              note="Themes you want to see more of."
              error={errors.selected_tags}
              count={preferences.selected_tags.length}
            >
              <div className={styles.chips}>
                {Array.from(new Set([...TAG_SUGGESTIONS, ...preferences.selected_tags])).map(
                  (t) => (
                    <Chip
                      key={t}
                      label={formatLabel(t)}
                      selected={preferences.selected_tags.includes(t)}
                      onClick={() => toggle("selected_tags", t)}
                    />
                  )
                )}
              </div>
              <ChipInput
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onAdd={() => addItem("selected_tags", newTag, setNewTag)}
                placeholder="Add a tag (e.g. Blockchain, B2B)"
                error={inputErrors.selected_tags}
              />
            </Question>
          </>
        )}

        {/* ══ Refinements — all optional ══ */}
        {stepKey === "refine" && (
          <>
            <Question
              title="How do you want to be involved?"
              note="How you'd expect to be engaged and paid."
              optional
              count={preferences.preferred_engagement_types.length}
            >
              <div className={styles.chips}>
                {ENGAGEMENT_TYPES.map((t) => (
                  <Chip
                    key={t}
                    label={formatLabel(t)}
                    selected={preferences.preferred_engagement_types.includes(t)}
                    onClick={() => toggle("preferred_engagement_types", t)}
                  />
                ))}
              </div>
            </Question>

            <Question
              title={
                ENABLE_EXTENDED_ONBOARDING
                  ? "Technologies you want to work with"
                  : "Your skills"
              }
              note={
                ENABLE_EXTENDED_ONBOARDING
                  ? "Different from what you can already do — this is what you'd like the work to involve."
                  : "Skills and technologies you want to work with."
              }
              optional
              count={preferences.preferred_skills.length}
            >
              <div className={styles.chips}>
                {Array.from(
                  new Set([...SKILL_SUGGESTIONS, ...preferences.preferred_skills])
                ).map((s) => (
                  <Chip
                    key={s}
                    label={formatLabel(s)}
                    selected={preferences.preferred_skills.includes(s)}
                    onClick={() => toggle("preferred_skills", s)}
                  />
                ))}
              </div>
              <ChipInput
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onAdd={() => addItem("preferred_skills", newSkill, setNewSkill)}
                placeholder="Add a skill (e.g. Python, React)"
                error={inputErrors.preferred_skills}
              />
            </Question>

            <div className={styles.summary}>
              <SummaryRow label="Business models" values={preferences.selected_categories} />
              <SummaryRow label="Industries" values={preferences.selected_fields} />
              <SummaryRow label="Stages" values={preferences.preferred_startup_stages} />
              <SummaryRow label="Tags" values={preferences.selected_tags} />
              {ENABLE_EXTENDED_ONBOARDING && (
                <>
                  <SummaryRow
                    label="You do"
                    values={extended.primary_discipline ? [extended.primary_discipline] : []}
                  />
                  <SummaryRow label="You can" values={extended.skills_offered} />
                  <SummaryRow
                    label="Availability"
                    values={
                      extended.weekly_availability ? [extended.weekly_availability] : []
                    }
                  />
                </>
              )}
            </div>
          </>
        )}
      </div>
    </WizardLayout>
  );
};

/* Reads back what the person chose, so the last screen confirms rather than
   just asking for more. */
function SummaryRow({ label, values }) {
  return (
    <div className={styles.summaryRow}>
      <span className={styles.summaryKey}>{label}</span>
      {values && values.length ? (
        <span className={styles.summaryValue}>
          {values.map((v) => formatLabel(v)).join(", ")}
        </span>
      ) : (
        <span className={styles.summaryEmpty}>Nothing selected</span>
      )}
    </div>
  );
}

/* ─── Investor section renderer ──────────────────────────────────────────
   Same data model and section types as before; the inline light-theme styles
   have been replaced with token-driven classes. */
function InvestorSection({
  section,
  investorPreferences,
  setInvestorPreferences,
  investorErrors,
  setInvestorErrors,
}) {
  const error = investorErrors[section.id];
  const value = investorPreferences[section.id];

  const update = (id, v) => {
    setInvestorPreferences((prev) => ({ ...prev, [id]: v }));
    setInvestorErrors((prev) => ({ ...prev, [id]: undefined }));
  };

  const updateNested = (id, key, v) => {
    setInvestorPreferences((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), [key]: v },
    }));
    setInvestorErrors((prev) => ({ ...prev, [id]: undefined }));
  };

  const toggleChip = (id, opt) => {
    setInvestorPreferences((prev) => {
      const cur = prev[id] || [];
      return {
        ...prev,
        [id]: cur.includes(opt) ? cur.filter((x) => x !== opt) : [...cur, opt],
      };
    });
    setInvestorErrors((prev) => ({ ...prev, [id]: undefined }));
  };

  const wrap = (children) => (
    <Question title={section.title} note={section.description} error={error}>
      {children}
    </Question>
  );

  if (section.type === "textarea") {
    return wrap(
      <textarea
        className={cn(styles.control, styles.textarea)}
        rows={4}
        value={value || ""}
        onChange={(e) => update(section.id, e.target.value)}
        placeholder='Example: "Leading $250-500k checks into climate + AI infra at pre-seed."'
      />
    );
  }

  if (section.type === "chips") {
    return wrap(
      <div className={styles.chips}>
        {(section.options || []).map((opt) => (
          <Chip
            key={opt}
            label={formatLabel(opt)}
            selected={Array.isArray(value) && value.includes(opt)}
            onClick={() => toggleChip(section.id, opt)}
          />
        ))}
      </div>
    );
  }

  if (section.type === "range") {
    return wrap(
      <div className={styles.row}>
        {[
          ["min", "Min"],
          ["max", "Max"],
        ].map(([k, lbl]) => (
          <div key={k} className={cn(styles.field, styles.rowItem)}>
            <span className={styles.fieldLabel}>{lbl}</span>
            <input
              className={styles.control}
              type="text"
              value={investorPreferences.check_size[k] || ""}
              onChange={(e) => updateNested("check_size", k, e.target.value)}
              placeholder={k === "min" ? "e.g. 100k" : "e.g. 500k"}
            />
          </div>
        ))}
        <div className={cn(styles.field, styles.rowItem)}>
          <span className={styles.fieldLabel}>Currency</span>
          <select
            className={cn(styles.control, styles.select)}
            value={investorPreferences.check_size.currency || ""}
            onChange={(e) => updateNested("check_size", "currency", e.target.value)}
          >
            {["USD", "EUR", "GBP", "CAD", "AUD", "INR"].map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>
    );
  }

  if (section.type === "range-percentage") {
    return wrap(
      <div className={styles.row}>
        {[
          ["min_pct", "Min %"],
          ["max_pct", "Max %"],
        ].map(([k, lbl]) => (
          <div key={k} className={cn(styles.field, styles.rowItem)}>
            <span className={styles.fieldLabel}>{lbl}</span>
            <input
              className={styles.control}
              type="number"
              value={investorPreferences.target_ownership[k] || ""}
              onChange={(e) => updateNested("target_ownership", k, e.target.value)}
              placeholder={k === "min_pct" ? "e.g. 5" : "e.g. 12"}
            />
          </div>
        ))}
      </div>
    );
  }

  if (section.type === "key-value") {
    const keyConfig =
      section.id === "valuation_caps"
        ? [
            { key: "post_money_max", label: "Post-money cap" },
            { key: "revenue_multiple_cap", label: "Revenue multiple cap" },
            { key: "ebitda_multiple_cap", label: "EBITDA multiple cap" },
          ]
        : [
            { key: "arr_min", label: "ARR minimum" },
            { key: "revenue_min", label: "Revenue minimum" },
            { key: "users_min", label: "Users minimum" },
            { key: "growth_min_pct", label: "Growth min %" },
          ];

    return wrap(
      <div className={styles.stack}>
        {keyConfig.map(({ key, label }) => (
          <div key={key} className={styles.field}>
            <span className={styles.fieldLabel}>{label}</span>
            <input
              className={styles.control}
              type="text"
              value={(investorPreferences[section.id] || {})[key] || ""}
              onChange={(e) => updateNested(section.id, key, e.target.value)}
              placeholder="Optional"
            />
          </div>
        ))}
      </div>
    );
  }

  if (section.type === "select") {
    const opts = (section.options || []).map((o) =>
      typeof o === "string" ? { value: o, label: formatLabel(o) } : o
    );
    return wrap(
      <select
        className={cn(styles.control, styles.select)}
        value={investorPreferences[section.id] || ""}
        onChange={(e) => update(section.id, e.target.value)}
      >
        <option value="">Select an option</option>
        {opts.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  }

  return null;
}

export default OnboardingPreferences;
export { OnboardingPreferences };
