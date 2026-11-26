import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../../contexts/AuthContext";
import apiClient from "../../utils/axiosConfig";
import { debugAuthStatus } from "../../utils/authDebug";
import WizardLayout from "../../components/layout/WizardLayout";
import { Button, Chip, Input } from "../../components/ui";
import cn from "../../utils/cn";
import styles from "./CreateStartupProject.module.css";

/* ─── Static data (unchanged values — the API stores these strings) ─────── */

const CATEGORIES = [
  { value: "saas", label: "SaaS" },
  { value: "marketplace", label: "Marketplace" },
  { value: "ecommerce", label: "Ecommerce" },
  { value: "agency", label: "Agency" },
  { value: "subscription", label: "Subscription" },
  { value: "social_platform", label: "Social Platform" },
  { value: "other", label: "Other" },
];

const STAGES = [
  "Idea Stage",
  "Pre-MVP",
  "MVP Built",
  "Early Traction",
  "Product-Market Fit",
  "Growth Stage",
  "Fundraising Stage",
];

const INDUSTRIES = [
  "Fintech",
  "HealthTech",
  "EdTech",
  "LegalTech",
  "Real Estate",
  "AI / ML",
  "Web3 / Crypto",
  "Media",
  "Gaming",
  "Robotics / Hardware",
  "Logistics",
  "Other",
];

const TOTAL_STEPS = 3;
const MIN_TITLE = 5;
const MIN_DESCRIPTION = 20;

const LockIcon = (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M7 11V8a5 5 0 0 1 10 0v3"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <rect
      x="4"
      y="11"
      width="16"
      height="10"
      rx="2"
      stroke="currentColor"
      strokeWidth="2"
    />
  </svg>
);

function Group({ label, required, hint, error, children }) {
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>
        {label}
        {required && <span className={styles.req}>*</span>}
      </legend>
      {hint && <p className={styles.hint}>{hint}</p>}
      {children}
      {error && <span className={styles.error}>{error}</span>}
    </fieldset>
  );
}

function Counter({ value, min }) {
  const len = value.trim().length;
  const met = len >= min;
  return (
    <span className={cn(styles.counter, met && styles.counterMet)}>
      {met ? `${len} characters` : `${len} of ${min} characters minimum`}
    </span>
  );
}

const CreateStartupProject = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState("forward");
  const [errors, setErrors] = useState({});

  /* Same fields and the same API payload as before. */
  const [formData, setFormData] = useState({
    title: "",
    role_title: "",
    description: "",
    field: "",
    website_url: "",
    stage: "",
    revenue: "",
    profit: "",
    asking_price: "",
    ttm_revenue: "",
    ttm_profit: "",
    last_month_revenue: "",
    last_month_profit: "",
    type: "collaboration",
    phase: "",
    team_size: "Just Me",
    category: "saas",
  });

  const set = (name, value) => setFormData((prev) => ({ ...prev, [name]: value }));
  const clearError = (name) => setErrors((prev) => ({ ...prev, [name]: undefined }));
  const handleInputChange = (e) => {
    set(e.target.name, e.target.value);
    clearError(e.target.name);
  };

  /* One chip list now drives both stage fields.

     The model has `stages` (a JSON list) and `phase` (a string), and every
     screen that displays or filters a startup reads `phase` — the
     Collaboration filter offers exactly the STAGES values below. The old form
     put the chosen stage in `stages` and asked separately for a free-text
     `phase` ("e.g. Seed Stage, Series A"), so the value the browse pages read
     was whatever the founder happened to type, and the chip never showed up
     anywhere. Writing both keeps old rows working and makes new ones filter. */
  const selectStage = (value) => {
    setFormData((prev) => ({ ...prev, stage: value, phase: value }));
    clearError("stage");
  };

  /* ── Per-step validation (same rules) ── */
  const validateStep = (s) => {
    const e = {};
    if (s === 1) {
      if (!formData.title || formData.title.trim().length < MIN_TITLE)
        e.title = `Startup name must be at least ${MIN_TITLE} characters.`;
      if (!formData.description || formData.description.trim().length < MIN_DESCRIPTION)
        e.description = `Description must be at least ${MIN_DESCRIPTION} characters.`;
      if (!formData.field.trim()) e.field = "Pick the industry you work in.";
    }
    if (s === 2) {
      if (!formData.stage) e.stage = "Pick the stage you're at.";
      if (!formData.team_size.trim()) e.team_size = "Team size is required.";
      if (formData.website_url.trim() && !/^https?:\/\//i.test(formData.website_url.trim())) {
        // Django's URLValidator rejects a bare domain.
        e.website_url = "Start the address with http:// or https://";
      }
    }
    return e;
  };

  const goNext = () => {
    const e = validateStep(step);
    if (Object.keys(e).length) {
      setErrors(e);
      return;
    }
    setErrors({});
    setDirection("forward");
    setStep((s) => s + 1);
  };

  const goBack = () => {
    setErrors({});
    setDirection("back");
    setStep((s) => s - 1);
  };

  const goToStep = (target) => {
    setErrors({});
    setDirection("back");
    setStep(target);
  };

  /* ── Submit (payload unchanged) ── */
  const handleSubmit = async () => {
    const e = { ...validateStep(1), ...validateStep(2) };
    if (Object.keys(e).length) {
      setErrors(e);
      setDirection("back");
      setStep(e.title || e.description || e.field ? 1 : 2);
      return;
    }

    if (!user || !user.id) {
      toast.error("Please log in first to create a startup.");
      navigate("/login");
      return;
    }

    debugAuthStatus();
    setLoading(true);

    try {
      const cleanedFormData = {
        title: formData.title,
        role_title: formData.role_title,
        description: formData.description,
        field: formData.field,
        website_url: formData.website_url || "",
        stages: formData.stage ? [formData.stage] : [],
        revenue: formData.revenue || "",
        profit: formData.profit || "",
        asking_price: formData.asking_price || "",
        ttm_revenue: formData.ttm_revenue || "",
        ttm_profit: formData.ttm_profit || "",
        last_month_revenue: formData.last_month_revenue || "",
        last_month_profit: formData.last_month_profit || "",
        type: formData.type,
        phase: formData.phase || "",
        team_size: formData.team_size || "",
        time_commitment: formData.time_commitment || "",
        category: formData.category || "other",
      };

      await apiClient.post("/api/startups", cleanedFormData);
      toast.success("Startup created.");
      navigate("/dashboard");
    } catch (error) {
      console.error("Startup creation error:", error);
      let msg = "Couldn't create the startup. Please try again.";
      const d = error.response?.data;
      if (d) {
        if (typeof d === "string" && d.includes("AnonymousUser")) {
          msg = "Your session expired. Please log in and try again.";
        } else if (d.message) {
          msg = d.message;
        } else if (d.error) {
          msg = d.error;
        } else if (d.detail) {
          msg = d.detail;
        } else if (typeof d === "object") {
          const firstKey = Object.keys(d)[0];
          if (firstKey && Array.isArray(d[firstKey])) {
            msg = `${firstKey}: ${d[firstKey][0]}`;
          } else if (firstKey && typeof d[firstKey] === "string") {
            msg = `${firstKey}: ${d[firstKey]}`;
          }
        }
      } else if (error.message) {
        msg = error.message;
      }
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const categoryLabel =
    CATEGORIES.find((c) => c.value === formData.category)?.label || formData.category;

  const HEADINGS = {
    1: {
      title: "Tell us about your startup",
      subtitle:
        "The name, what you're building and who it's for. This is what people see first when they come across your listing.",
    },
    2: {
      title: "Stage and setup",
      subtitle: "Where the startup is today, so the right people find it.",
    },
    3: {
      title: "Ready to publish?",
      subtitle:
        "Check it over. You can edit any of this from your dashboard after it goes live.",
    },
  };

  return (
    <WizardLayout
      step={step}
      totalSteps={TOTAL_STEPS}
      direction={direction}
      title={HEADINGS[step].title}
      subtitle={HEADINGS[step].subtitle}
      footer={
        step === 1 ? (
          <>
            <Button variant="ghost" onClick={() => navigate("/dashboard")}>
              Cancel
            </Button>
            <Button size="lg" onClick={goNext}>
              Continue
            </Button>
          </>
        ) : step === 2 ? (
          <>
            <Button variant="ghost" onClick={goBack}>
              Back
            </Button>
            <Button size="lg" onClick={goNext}>
              Continue
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={goBack} disabled={loading}>
              Back
            </Button>
            <Button size="lg" onClick={handleSubmit} loading={loading}>
              Create startup
            </Button>
          </>
        )
      }
    >
      {/* ══ Step 1 — basics ═══════════════════════════════════════════════ */}
      {step === 1 && (
        <>
          <Group label="Startup name" required error={errors.title}>
            <Input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              placeholder="TechFlow"
            />
            <Counter value={formData.title} min={MIN_TITLE} />
          </Group>

          <Group
            label="Business model"
            hint="How the startup makes money. Pick the closest fit."
          >
            <div className={styles.chips}>
              {CATEGORIES.map((cat) => (
                <Chip
                  key={cat.value}
                  label={cat.label}
                  selected={formData.category === cat.value}
                  onClick={() => set("category", cat.value)}
                />
              ))}
            </div>
          </Group>

          <Group label="What are you building?" required error={errors.description}>
            <Input
              multiline
              rows={5}
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="What the product does, who it's for, and the problem it solves."
            />
            <Counter value={formData.description} min={MIN_DESCRIPTION} />
          </Group>

          <Group label="Industry" required error={errors.field}>
            <div className={styles.chips}>
              {INDUSTRIES.map((ind) => (
                <Chip
                  key={ind}
                  label={ind}
                  selected={formData.field === ind}
                  onClick={() => {
                    set("field", ind);
                    clearError("field");
                  }}
                />
              ))}
            </div>
          </Group>
        </>
      )}

      {/* ══ Step 2 — stage and setup ══════════════════════════════════════ */}
      {step === 2 && (
        <>
          <Group
            label="Stage"
            required
            hint="This is how your startup is filtered on the browse pages, so pick the one that matches today — not where you're heading."
            error={errors.stage}
          >
            <div className={styles.chips}>
              {STAGES.map((s) => (
                <Chip
                  key={s}
                  label={s}
                  selected={formData.stage === s}
                  onClick={() => selectStage(s)}
                />
              ))}
            </div>
          </Group>

          <Group label="Listing type">
            <div className={styles.locked}>
              <span className={styles.lockedMark}>{LockIcon}</span>
              <div className={styles.lockedBody}>
                <p className={styles.lockedTitle}>Collaboration</p>
                <p className={styles.lockedText}>
                  You&apos;re listing to find co-founders, engineers and other
                  people to build with. Listing a startup for sale is coming
                  later.
                </p>
              </div>
            </div>
          </Group>

          <div className={styles.row}>
            <Input
              label="Website"
              optional
              type="url"
              name="website_url"
              value={formData.website_url}
              onChange={handleInputChange}
              placeholder="https://yourstartup.com"
              error={errors.website_url}
            />
            <Input
              label="Team size"
              type="text"
              name="team_size"
              value={formData.team_size}
              readOnly
              hint="Counts up on its own as people join."
            />
          </div>
        </>
      )}

      {/* ══ Step 3 — review ═══════════════════════════════════════════════ */}
      {step === 3 && (
        <>
          <div className={styles.review}>
            {[
              ["Startup", formData.title, 1],
              ["Business model", categoryLabel, 1],
              ["Industry", formData.field, 1],
              ["Stage", formData.stage, 2],
              ["Team size", formData.team_size, null],
              ["Website", formData.website_url, 2],
            ].map(([key, value, fromStep]) => (
              <div key={key} className={styles.reviewRow}>
                <span className={styles.reviewKey}>
                  {key}
                  {/* Team size is set by the platform, so it has no step to
                      jump back to. */}
                  {fromStep && (
                    <button
                      type="button"
                      className={styles.editLink}
                      onClick={() => goToStep(fromStep)}
                    >
                      Edit
                    </button>
                  )}
                </span>
                <span
                  className={cn(styles.reviewValue, !value && styles.reviewEmpty)}
                >
                  {value || "Not set"}
                </span>
              </div>
            ))}
          </div>

          <p className={styles.reviewNote}>
            New listings are reviewed before they appear publicly. You can post
            positions as soon as the startup is created.
          </p>
        </>
      )}
    </WizardLayout>
  );
};

export default CreateStartupProject;
