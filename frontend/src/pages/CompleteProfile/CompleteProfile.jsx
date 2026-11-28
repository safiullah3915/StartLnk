import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Bounce, toast } from "react-toastify";
import { useAuth } from "../../contexts/AuthContext";
import { API_BASE_URL } from "../../utils/api";
import WizardLayout from "../../components/layout/WizardLayout";
import { Button, Input } from "../../components/ui";
import cn from "../../utils/cn";
import styles from "./CompleteProfile.module.css";

const RocketIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 2c3.5 2 5.5 6 5.5 10 0 1.4-.2 2.7-.6 4H7.1a14 14 0 0 1-.6-4C6.5 8 8.5 4 12 2z" />
    <circle cx="12" cy="9" r="2" />
    <path d="M7.5 16 5 19l3-.5M16.5 16 19 19l-3-.5M10.5 20h3" />
  </svg>
);

const GrowthIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 20h18" />
    <rect x="5" y="12" width="3.5" height="6" rx="1" />
    <rect x="10.25" y="8" width="3.5" height="10" rx="1" />
    <rect x="15.5" y="4" width="3.5" height="14" rx="1" />
  </svg>
);

/* Role list unchanged — investor stays commented out, as before. */
const ROLES = [
  {
    value: "entrepreneur",
    label: "Entrepreneur",
    desc: "Building or scaling a startup",
    icon: RocketIcon,
  },
  {
    value: "student",
    label: "Student / Professional",
    desc: "Looking for opportunities to grow",
    icon: GrowthIcon,
  },
  // { value: "investor", label: "Investor", desc: "Seeking startups to fund or advise" },
];

const TOTAL_STEPS = 2;
// Username must contain only lowercase letters, numbers, and "."
const USERNAME_REGEX = /^[a-z0-9.]+$/;

function CompleteProfile() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signup, isAuthenticated } = useAuth();

  const googleData = location.state || {};
  const isGoogleUser = googleData.isGoogleUser || false;

  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState("forward");
  const [fullName, setFullName] = useState(googleData.full_name || "");
  const [name, setName] = useState("");
  const [fullNameError, setFullNameError] = useState("");
  const [nameError, setNameError] = useState("");
  const [role, setRole] = useState("entrepreneur");
  const [loading, setLoading] = useState(false); // step-2 submit spinner
  const [checking, setChecking] = useState(false); // step-1 username check spinner
  const [error, setError] = useState("");

  const email = googleData.email || sessionStorage.getItem("signup_email") || "";
  const password = sessionStorage.getItem("signup_password") || "";

  // Guard: no credentials → back to signup
  useEffect(() => {
    if (!email || (!password && !isGoogleUser)) {
      navigate("/signup", { replace: true });
    }
  }, [email, password, isGoogleUser, navigate]);

  // Guard: already logged in → dashboard
  useEffect(() => {
    if (isAuthenticated) navigate("/dashboard", { replace: true });
  }, [isAuthenticated, navigate]);

  // ── Local username format validation ───────────────────────────────────
  const localValidate = (value) => {
    const trimmed = value.trim();
    if (!trimmed) return "Username is required.";
    if (value.includes(" ")) return "Username cannot contain spaces.";
    if (trimmed.length < 1 || trimmed.length > 30)
      return "Username must be between 1 and 30 characters.";
    if (!USERNAME_REGEX.test(trimmed))
      return 'Username can only contain lowercase letters, numbers, and "."';
    return "";
  };

  // ── Step 1: Continue (format check + backend availability check) ───────
  const handleContinue = async (e) => {
    e.preventDefault();
    setNameError("");
    setFullNameError("");

    // 0. Full Name check
    if (!fullName.trim()) {
      setFullNameError("Full name is required.");
      return;
    }

    // 1. Local format check
    const formatErr = localValidate(name);
    if (formatErr) {
      setNameError(formatErr);
      return;
    }

    // 2. Backend availability check
    setChecking(true);
    try {
      const res = await fetch(
        `${API_BASE_URL}/check-username?username=${encodeURIComponent(name.trim())}`
      );
      const data = await res.json();

      if (!data.available) {
        setNameError(data.error || "Username is not available.");
        return;
      }
    } catch {
      // Network error — don't block the user, let the final signup catch it
    } finally {
      setChecking(false);
    }

    setDirection("forward");
    setStep(2);
  };

  // ── Step 2: Complete signup ────────────────────────────────────────────
  const handleComplete = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await signup(
        name.trim(),
        email,
        password,
        role,
        "",
        fullName.trim(),
        isGoogleUser
      );

      if (result.success) {
        sessionStorage.removeItem("signup_email");
        sessionStorage.removeItem("signup_password");

        toast.success("Account created successfully!", {
          position: "top-center",
          autoClose: 2000,
          theme: "dark",
          transition: Bounce,
        });

        if (result.requiresVerification) {
          toast.info("Please check your email to verify your account.");
          setTimeout(
            () =>
              navigate(`/verify-email?email=${encodeURIComponent(email)}`, {
                replace: true,
              }),
            500
          );
        } else {
          setTimeout(
            () => navigate("/onboarding-preferences", { replace: true }),
            500
          );
        }
      } else {
        const raw = result.error || "";
        const msg = raw.toLowerCase();

        // Username errors → go back to step 1
        if (
          msg.includes("username") &&
          (msg.includes("already exists") ||
            msg.includes("unique") ||
            msg.includes("taken") ||
            msg.includes("valid") ||
            msg.includes("characters"))
        ) {
          setDirection("back");
          setStep(1);
          setNameError(
            raw.includes("already") || raw.includes("unique")
              ? "This username is already taken. Please choose a different one."
              : 'Username can only contain lowercase letters, numbers, and "."'
          );
          return;
        }

        // If it's a specific error we got from the backend, show it directly
        if (raw && !msg.includes("internal server error")) {
          setError(raw);
          return;
        }

        // Technical fallback
        setError("Our servers are busy right now. Please try again in a moment.");
      }
    } catch {
      setError("Our servers are busy right now. Please try again in a moment.");
    } finally {
      setLoading(false);
    }
  };

  const goBack = () => {
    setDirection("back");
    setError("");
    setStep(1);
  };

  // ── Render ──────────────────────────────────────────────────────────────

  const isStep1 = step === 1;

  return (
    <WizardLayout
      step={step}
      totalSteps={TOTAL_STEPS}
      direction={direction}
      title={isStep1 ? "Let's set up your account" : "How will you use StartLnk?"}
      subtitle={
        isStep1
          ? "Your name is what founders and collaborators will see. Your username is your handle on the platform."
          : "This decides what you see and what you can post. You can change it later in account settings."
      }
      footer={
        isStep1 ? (
          <>
            {/* Keeps the single button right-aligned inside the layout's
                space-between footer. */}
            <span />
            <Button type="submit" form="cp-step-1" loading={checking} size="lg">
              Continue
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={goBack} disabled={loading}>
              Back
            </Button>
            <Button
              type="submit"
              form="cp-step-2"
              loading={loading}
              size="lg"
            >
              Create account
            </Button>
          </>
        )
      }
    >
      {isStep1 ? (
        <form id="cp-step-1" onSubmit={handleContinue} className={styles.fields}>
          <Input
            label="Full name"
            placeholder="e.g. Mark Carter"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (fullNameError) setFullNameError("");
            }}
            error={fullNameError}
            autoFocus
            autoComplete="name"
          />

          <Input
            label="Username"
            placeholder="mark.carter"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (nameError) setNameError("");
            }}
            error={nameError}
            hint={
              checking ? (
                <span className={styles.checking}>
                  <span className={styles.spinner} aria-hidden="true" />
                  Checking availability
                </span>
              ) : (
                'Lowercase letters, numbers and dots only.'
              )
            }
            autoComplete="username"
            spellCheck="false"
          />
        </form>
      ) : (
        <form id="cp-step-2" onSubmit={handleComplete}>
          <div className={styles.roles}>
            {ROLES.map((item) => (
              <label
                key={item.value}
                className={cn(
                  styles.role,
                  role === item.value && styles.roleSelected
                )}
              >
                <input
                  className={styles.roleInput}
                  type="radio"
                  name="role"
                  value={item.value}
                  checked={role === item.value}
                  onChange={() => setRole(item.value)}
                />
                <span className={styles.roleIcon}>{item.icon}</span>
                <span className={styles.roleLabel}>{item.label}</span>
                <span className={styles.roleDesc}>{item.desc}</span>
              </label>
            ))}
          </div>

          <p className={styles.roleNote}>
            Signing in as <strong>{email}</strong>.
          </p>

          {error && (
            <p className={styles.formError} role="alert">
              {error}
            </p>
          )}
        </form>
      )}
    </WizardLayout>
  );
}

export default CompleteProfile;
export { CompleteProfile };
