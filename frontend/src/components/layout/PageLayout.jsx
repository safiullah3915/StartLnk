import React from "react";
import PropTypes from "prop-types";
import { useNavigate } from "react-router-dom";
import styles from "./PageLayout.module.css";
import { Navbar } from "../Navbar/Navbar";
import { Footer } from "../Footer/Footer";
import { Container } from "../ui";
import useDarkSurface from "../../hooks/useDarkSurface";

const BackIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M19 12H5" />
    <path d="m12 19-7-7 7-7" />
  </svg>
);

/**
 * Shell for standalone content pages (About, Contact, FAQ, Privacy, Terms).
 *
 * Takes the masthead copy as props so every one of those pages gets the same
 * heading rhythm, and wraps them in the real Navbar and Footer instead of the
 * per-page copies they each used to carry.
 */
export default function PageLayout({
  title,
  lede,
  meta,
  showBack = true,
  children,
  containerSize = "default",
}) {
  useDarkSurface();
  const navigate = useNavigate();

  return (
    <div className={styles.page}>
      <a className="sl-skip-link" href="#main">
        Skip to content
      </a>

      <Navbar />

      <header className={styles.masthead}>
        <Container size={containerSize}>
          {showBack && (
            <button
              type="button"
              className={styles.back}
              onClick={() => navigate(-1)}
            >
              {BackIcon}
              Back
            </button>
          )}

          <h1 className={styles.title}>{title}</h1>
          {lede && <p className={styles.lede}>{lede}</p>}
          {meta && <p className={styles.meta}>{meta}</p>}
        </Container>
      </header>

      <main id="main" className={styles.body}>
        {children}
      </main>

      <Footer />
    </div>
  );
}

PageLayout.propTypes = {
  title: PropTypes.node.isRequired,
  lede: PropTypes.node,
  meta: PropTypes.node,
  showBack: PropTypes.bool,
  children: PropTypes.node,
  containerSize: PropTypes.oneOf(["narrow", "default", "wide", "full"]),
};
