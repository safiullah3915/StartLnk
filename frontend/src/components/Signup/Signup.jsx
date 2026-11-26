import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bounce, toast } from "react-toastify";
import { useGoogleLogin } from "@react-oauth/google";
import { useAuth } from "../../contexts/AuthContext";
import apiClient from "../../utils/axiosConfig";
import AuthLayout from "../auth/AuthLayout";
import GoogleButton from "../auth/GoogleButton";
import styles from "../auth/AuthLayout.module.css";

const PANEL_POINTS = [
  "Pick your role — founder, builder or investor — and the app adapts to it.",
  "Founders post startups with stage, industry and open positions.",
  "Builders apply once per startup and track every application.",
];

function Signup() {
  const navigate = useNavigate();
  const { setAuthData } = useAuth();

  // eslint-disable-next-line no-unused-vars -- backs the dormant email/password form below
  const [password, setPassword] = useState("");
  // eslint-disable-next-line no-unused-vars -- backs the dormant email/password form below
  const [email, setEmail] = useState("");
  const [show, setShow] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const googleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setIsLoading(true);
      try {
        const response = await apiClient.post("/auth/google-verify", {
          token: tokenResponse.access_token,
        });

        const data = response.data;

        if (data.is_existing_user) {
          // CASE 1: EXISTING USER -> Log in directly
          setAuthData(data.user, data.auth_token);

          if (data.user.onboarding_completed) {
            navigate("/search");
          } else {
            navigate("/onboarding-preferences");
          }
          toast.success("Welcome back!");
        } else {
          // CASE 2: NEW USER -> Go to complete profile
          navigate("/complete-profile", {
            state: {
              email: data.email,
              full_name: data.full_name,
              isGoogleUser: true,
            },
          });
        }
      } catch (error) {
        console.error("Google verification failed:", error);
        toast.error("Google signup failed. Please try again.");
      } finally {
        setIsLoading(false);
      }
    },
    onError: () => toast.error("Google Signup Failed"),
  });

  function passwordError() {
    toast.error("Password must be at least 8 characters", {
      position: "top-center",
      autoClose: 3000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
      draggable: true,
      theme: "dark",
      transition: Bounce,
    });
  }

  // eslint-disable-next-line no-unused-vars -- backs the dormant email/password form below
  const passwordToggle = () => {
    setShow(!show);
  };

  // eslint-disable-next-line no-unused-vars -- backs the dormant email/password form below
  const handleNext = async (e) => {
    e.preventDefault();

    if (password.length < 8) {
      passwordError();
      return;
    }
    if (!email.trim() || !password.trim()) {
      toast.error("Please fill in all fields", {
        position: "top-center",
        autoClose: 3000,
      });
      return;
    }

    setIsLoading(true);
    try {
      // Artificial delay for better UX (so 'Verifying...' is actually seen)
      await new Promise((resolve) => setTimeout(resolve, 800));

      // Early email availability check
      const response = await apiClient.get(
        `/check-email?email=${encodeURIComponent(email.trim())}`
      );

      if (response.data.available === false) {
        toast.error(response.data.error || "This email is already registered", {
          position: "top-center",
          autoClose: 4000,
        });
        setIsLoading(false);
        return;
      }

      // Store credentials temporarily
      sessionStorage.setItem("signup_email", email.trim());
      sessionStorage.setItem("signup_password", password);

      navigate("/complete-profile");
    } catch (error) {
      console.error("Email check failed:", error);
      // If the check fails for some reason (e.g. server down), we still let
      // them proceed but we store the credentials. The final signup will still
      // catch the error.
      sessionStorage.setItem("signup_email", email.trim());
      sessionStorage.setItem("signup_password", password);
      navigate("/complete-profile");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="One account covers founding, joining and investing."
      panelTitle="Join early, before the job exists."
      panelPoints={PANEL_POINTS}
      panelCaption="Every startup here began as one person."
      altPrompt="Already have an account?"
      altLinkLabel="Log in"
      altLinkTo="/login"
      busy={isLoading}
      busyLabel="Setting things up"
    >
      <GoogleButton
        onClick={() => googleLogin()}
        disabled={isLoading}
        label="Continue with Google"
      />

      {/* ── Email/password signup is intentionally disabled — Google only ──
          handleNext, passwordError and passwordToggle are kept wired so this
          block can be restored by deleting the comment markers.

      <div className={styles.divider}>
        <span>or sign up with email</span>
      </div>

      <Input
        label="Email address"
        type="email"
        name="email"
        placeholder="name@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <Input
        label="Password"
        type={show ? "text" : "password"}
        name="password"
        placeholder="At least 8 characters"
        hint="Use 8 characters or more."
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        affix={
          <Button variant="ghost" size="sm" onClick={passwordToggle}>
            {show ? "Hide" : "Show"}
          </Button>
        }
      />

      <Button
        type="submit"
        fullWidth
        size="lg"
        loading={isLoading}
        onClick={handleNext}
      >
        Continue
      </Button>
      */}

      <p className={styles.terms}>
        By continuing you agree to our{" "}
        <Link to="/terms">Terms of Service</Link> and{" "}
        <Link to="/privacy">Privacy Policy</Link>.
      </p>
    </AuthLayout>
  );
}

export default Signup;
export { Signup };
