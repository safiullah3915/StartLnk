import React from "react";
import styles from "./About.module.css";
import SEOHead from "../../components/SEOHead/SEOHead";
import PageLayout from "../../components/layout/PageLayout";
import { Button, Container } from "../../components/ui";

/* Copy carried over unchanged from the previous version of this page. */
const VALUES = [
  {
    title: "Collaboration",
    text: "Find partners who share your passion and complement your skills.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    title: "Speed",
    text: "Go from idea to MVP faster by connecting with pre-vetted talent.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
      </svg>
    ),
  },
  {
    title: "Vision",
    text: "Build companies that solve real problems on a global scale.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="12" r="6" />
        <circle cx="12" cy="12" r="2" />
      </svg>
    ),
  },
];

const About = () => (
  <>
    <SEOHead
      title="About StartLnk — the Startup Collaboration Ecosystem"
      description="StartLnk is Pakistan's leading startup ecosystem connecting founders, investors, developers, and students. Learn about our mission to empower startup collaboration and innovation across Pakistan."
      canonical="https://startlnk.xyz/about"
      og={{
        title: "About StartLnk",
        description: "Pakistan's #1 startup collaboration ecosystem.",
        url: "https://startlnk.xyz/about",
      }}
      twitter={{
        title: "About StartLnk",
        description:
          "Learn about StartLnk's mission to power the startup ecosystem.",
      }}
      schema={{
        "@context": "https://schema.org",
        "@type": "AboutPage",
        name: "About StartLnk",
        url: "https://startlnk.xyz/about",
        description: "Pakistan's leading startup collaboration ecosystem.",
      }}
    />

    <PageLayout
      title="Empowering the next generation of founders."
      lede="StartLnk was founded with a single mission: to bridge the gap between visionary entrepreneurs and world-class talent. In an era where building a startup is harder than ever, we provide the ecosystem necessary for collaboration to thrive."
    >
      <Container>
        <div className={styles.values}>
          {VALUES.map((value) => (
            <section key={value.title} className={styles.value}>
              <span className={styles.icon} aria-hidden="true">
                {value.icon}
              </span>
              <h2 className={styles.valueTitle}>{value.title}</h2>
              <p className={styles.valueText}>{value.text}</p>
            </section>
          ))}
        </div>

        <div className={styles.closing}>
          <p className={styles.closingText}>
            The fastest way to understand StartLnk is to look at what&apos;s
            open right now.
          </p>
          <div className={styles.closingActions}>
            <Button to="/collaboration" variant="primary">
              Browse open roles
            </Button>
            <Button to="/contact" variant="secondary">
              Talk to us
            </Button>
          </div>
        </div>
      </Container>
    </PageLayout>
  </>
);

export default About;
