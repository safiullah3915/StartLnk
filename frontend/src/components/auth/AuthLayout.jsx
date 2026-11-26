import React from "react";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import styles from "./AuthLayout.module.css";
import { Navbar } from "../Navbar/Navbar";
import TeamConstellation from "./TeamConstellation";
import useDarkSurface from "../../hooks/useDarkSurface";

/**
 * Split-screen shell shared by Login and Signup so the two screens cannot
 * drift apart again. The left panel is supporting brand material; the right
 * side owns the actual form.
 */
export default function AuthLayout({
  title,
  subtitle,
  panelTitle,
  panelPoints,
  panelCaption,
  children,
  altPrompt,
  altLinkLabel,
  altLinkTo,
  busy = false,
  busyLabel = "Just a moment",
}) {
  useDarkSurface();

  return (
    <>
      <Navbar />

      {busy && (
        <div className={styles.overlay} role="status" aria-live="polite">
          <div className={styles.overlaySpinner} aria-hidden="true" />
          <p className={styles.overlayText}>{busyLabel}</p>
        </div>
      )}

      <div className={styles.shell}>
        <aside className={styles.panel}>
          <div className={styles.panelBackdrop} aria-hidden="true" />
          <div className={styles.panelGrid} aria-hidden="true" />

          {/* The navbar already carries the logo, so the panel leads with the
              idea instead of repeating the mark. */}
          <TeamConstellation caption={panelCaption} />

          <div className={styles.panelBody}>
            <h2 className={styles.panelTitle}>{panelTitle}</h2>
            <div className={styles.panelPoints}>
              {panelPoints.map((point) => (
                <p key={point} className={styles.panelPoint}>
                  {point}
                </p>
              ))}
            </div>
          </div>

          <p className={styles.panelFoot}>
            Pakistan&apos;s startup collaboration ecosystem.
          </p>
        </aside>

        <main className={styles.formSide}>
          <div className={styles.form}>
            <h1 className={styles.title}>{title}</h1>
            <p className={styles.subtitle}>{subtitle}</p>

            <div className={styles.content}>{children}</div>

            <p className={styles.alt}>
              {altPrompt}{" "}
              <Link to={altLinkTo} className={styles.altLink}>
                {altLinkLabel}
              </Link>
            </p>
          </div>
        </main>
      </div>
    </>
  );
}

AuthLayout.propTypes = {
  title: PropTypes.node.isRequired,
  subtitle: PropTypes.node,
  panelTitle: PropTypes.node.isRequired,
  panelPoints: PropTypes.arrayOf(PropTypes.string).isRequired,
  panelCaption: PropTypes.string,
  children: PropTypes.node,
  altPrompt: PropTypes.string,
  altLinkLabel: PropTypes.string,
  altLinkTo: PropTypes.string,
  busy: PropTypes.bool,
  busyLabel: PropTypes.string,
};
