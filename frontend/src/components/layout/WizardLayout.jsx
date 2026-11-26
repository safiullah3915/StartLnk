import React from "react";
import PropTypes from "prop-types";
import styles from "./WizardLayout.module.css";
import cn from "../../utils/cn";
import { Navbar } from "../Navbar/Navbar";
import useDarkSurface from "../../hooks/useDarkSurface";

/**
 * Shell for the multi-step screens between signup and the app.
 *
 * Owns the navbar, the progress bar and the heading rhythm so CompleteProfile
 * and OnboardingPreferences cannot drift apart. Each screen supplies its own
 * step body and footer controls.
 */
export default function WizardLayout({
  step,
  totalSteps,
  title,
  subtitle,
  eyebrow,
  direction = "forward",
  children,
  footer,
}) {
  useDarkSurface();

  const pct = totalSteps > 0 ? Math.round((step / totalSteps) * 100) : 100;

  return (
    <div className={styles.page}>
      <Navbar />

      <div
        className={styles.progress}
        role="progressbar"
        aria-valuenow={step}
        aria-valuemin={1}
        aria-valuemax={totalSteps}
        aria-label="Setup progress"
      >
        <div className={styles.progressFill} style={{ width: `${pct}%` }} />
      </div>

      <div className={styles.body}>
        <div className={styles.inner}>
          <div
            className={cn(
              styles.head,
              direction === "back" ? styles.stepBack : styles.step
            )}
            key={`head-${step}`}
          >
            <p className={styles.stepLabel}>
              {eyebrow || (totalSteps > 1 ? `Step ${step} of ${totalSteps}` : "Setup")}
            </p>
            <h1 className={styles.title}>{title}</h1>
            {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          </div>

          <div
            className={direction === "back" ? styles.stepBack : styles.step}
            key={`body-${step}`}
          >
            {children}
          </div>

          {footer && <div className={styles.nav}>{footer}</div>}
        </div>
      </div>
    </div>
  );
}

WizardLayout.propTypes = {
  step: PropTypes.number.isRequired,
  totalSteps: PropTypes.number.isRequired,
  title: PropTypes.node.isRequired,
  subtitle: PropTypes.node,
  eyebrow: PropTypes.node,
  direction: PropTypes.oneOf(["forward", "back"]),
  children: PropTypes.node,
  footer: PropTypes.node,
};
