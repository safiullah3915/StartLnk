import React from "react";
import styles from "./Contact.module.css";
import SEOHead from "../../components/SEOHead/SEOHead";
import PageLayout from "../../components/layout/PageLayout";
import { Button, Container } from "../../components/ui";

const EMAIL = "startlnk3915@gmail.com";

const MailIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
    <polyline points="22,6 12,13 2,6" />
  </svg>
);

/* This page previously shipped no SEOHead, unlike its siblings; it has one
   now so the tab title and share card match the rest of the site. */
const Contact = () => (
  <>
    <SEOHead
      title="Contact StartLnk"
      description="Get in touch with the StartLnk team about joining a startup, recruiting talent, or anything else about the platform."
      canonical="https://startlnk.xyz/contact"
      og={{
        title: "Contact StartLnk",
        description: "Questions about joining a startup or recruiting talent?",
        url: "https://startlnk.xyz/contact",
      }}
      twitter={{
        title: "Contact StartLnk",
        description: "Questions about joining a startup or recruiting talent?",
      }}
      schema={{
        "@context": "https://schema.org",
        "@type": "ContactPage",
        name: "Contact StartLnk",
        url: "https://startlnk.xyz/contact",
      }}
    />

    <PageLayout
      title="We're here to help."
      lede="Have questions about joining a startup or recruiting talent? Reach out to our team."
      containerSize="narrow"
    >
      <Container size="narrow">
        <section className={styles.block}>
          <span className={styles.icon} aria-hidden="true">
            {MailIcon}
          </span>

          <div>
            <p className={styles.label}>Support email</p>
            <a href={`mailto:${EMAIL}`} className={styles.address}>
              {EMAIL}
            </a>
          </div>

          <p className={styles.note}>
            Tell us your role and what you&apos;re trying to do — founder,
            builder or investor — and we can point you at the right part of the
            platform.
          </p>
        </section>

        <div className={styles.elsewhere}>
          <p className={styles.elsewhereText}>
            Looking for a quick answer? Most questions are covered already.
          </p>
          <Button to="/faq" variant="secondary">
            Read the FAQ
          </Button>
        </div>
      </Container>
    </PageLayout>
  </>
);

export default Contact;
