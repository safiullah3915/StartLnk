import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Link } from "react-router-dom";
import { Bounce, toast } from "react-toastify";
import { useGoogleLogin } from "@react-oauth/google";
import { useAuth } from "../../contexts/AuthContext";
import apiClient from "../../utils/axiosConfig";
import AuthLayout from "../auth/AuthLayout";
import GoogleButton from "../auth/GoogleButton";
import styles from "../auth/AuthLayout.module.css";

const PANEL_POINTS = [
  "Roles listed with the stage, equity and time commitment stated up front.",
  "Filter by business model, industry, stage and team size.",
  "Message founders directly once you apply.",
];

function Login() {
  const { login, isAuthenticated, setAuthData } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // eslint-disable-next-line no-unused-vars -- backs the dormant email/password form below
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  const googleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setLoading(true);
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
        toast.error("Google sign-in failed. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    onError: () => toast.error("Google Login Failed"),
  });

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate("/search");
    }
  }, [isAuthenticated, navigate]);

  // Pre-fill email from URL params if available
  useEffect(() => {
    const emailParam = searchParams.get("email");
    if (emailParam) {
      setEmail(emailParam);
    }
  }, [searchParams]);

  // eslint-disable-next-line no-unused-vars -- backs the dormant email/password form below
  const forgetPasswords = () => {
    navigate("/auth/forget-password");
  };

  // eslint-disable-next-line no-unused-vars -- backs the dormant email/password form below
  const passwordToggle = () => {
    setShow(!show);
  };

  // ── Notifications ───────────────────────────────────────────────────────

  // eslint-disable-next-line no-unused-vars -- backs the dormant email/password form below
  function passwordError() {
    toast.error("Password must be greater than 8 characters", {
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

  function wrongCredentials() {
    toast.error("Wrong credentials", {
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

  function emailNotVerified() {
    toast.error(
      "Email not verified. Please check your email for verification code.",
      {
        position: "top-center",
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        theme: "dark",
        transition: Bounce,
      }
    );
  }

  function serverError() {
    toast.error("Internal Server Error", {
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

  function success() {
    toast.success("Login Succesfully", {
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
  const loginCredentials = async (e) => {
    e.preventDefault();

    if (!email.trim() || !password.trim()) {
      toast.error("Please fill in all fields");
      return;
    }

    setLoading(true);

    try {
      const result = await login(email, password);

      if (result.success) {
        success();
        navigate("/search");
      } else {
        if (result.error === "Wrong credentials") {
          wrongCredentials();
        } else if (
          result.needsVerification ||
          result.error === "Email not verified" ||
          result.error.includes("not verified")
        ) {
          emailNotVerified();
          // Store email for verification and redirect
          localStorage.setItem("pendingLoginEmail", email);
          setTimeout(() => {
            navigate(`/verify-email?email=${encodeURIComponent(email)}`);
          }, 2000);
        } else {
          serverError();
        }
      }
    } catch (error) {
      console.error("Login failed:", error);
      serverError();
    } finally {
      setLoading(false);
    }
  };

  // eslint-disable-next-line no-unused-vars -- backs the dormant email/password form below
  const allFieldsFill = () => password.trim() !== "" && email.trim() !== "";

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to pick up where you left off."
      panelTitle="The team comes before the company."
      panelPoints={PANEL_POINTS}
      panelCaption="Five people, one startup. That's the whole idea."
      altPrompt="New to StartLnk?"
      altLinkLabel="Create an account"
      altLinkTo="/signup"
      busy={loading}
      busyLabel="Signing you in"
    >
      <GoogleButton
        onClick={() => googleLogin()}
        disabled={loading}
        label="Continue with Google"
      />

      {/* ── Email/password sign-in is intentionally disabled — Google only ──
          The handlers above (login, loginCredentials, the toast helpers and
          the password toggle) are kept wired so this block can be restored by
          deleting the comment markers, with no other change.

      <div className={styles.divider}>
        <span>or sign in with email</span>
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
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        affix={
          <Button variant="ghost" size="sm" onClick={passwordToggle}>
            {show ? "Hide" : "Show"}
          </Button>
        }
      />

      <button type="button" className={styles.forgot} onClick={forgetPasswords}>
        Forgot password?
      </button>

      <Button
        type="submit"
        fullWidth
        size="lg"
        loading={loading}
        disabled={!allFieldsFill()}
        onClick={loginCredentials}
      >
        Sign in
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

export { Login };
export default Login;
