import React from "react";
import styles from "./FAQ.module.css";
import SEOHead from "../../components/SEOHead/SEOHead";
import PageLayout from "../../components/layout/PageLayout";
import { Button, Container } from "../../components/ui";

/* Questions and answers are unchanged from the previous version of this page;
   they also feed the FAQPage schema below, so editing one updates both. */
const faqs = [
  {
    question: "How do I join a startup?",
    answer:
      'Browse the Startup Grid, find a project that matches your skills, and click "Apply to Join". Fill out your cover letter and experience to get started.',
  },
  {
    question: "Is it free to use?",
    answer:
      "StartLnk is free for individuals looking to collaborate. We offer premium features for startups seeking mass recruitment and advanced analytics.",
  },
  {
    question: "How does revenue sharing work?",
    answer:
      "Revenue sharing agreements are handled directly between founders and collaborators through our standardized legal templates.",
  },
  {
    question: "Can I list my own startup?",
    answer:
      'Yes! Navigate to the Startup Grid and click the "Create Startup" button to start recruiting your dream team.',
  },
];

const FAQ = () => (
  <>
    <SEOHead
      title="FAQ — StartLnk Startup Collaboration Platform"
      description="Frequently asked questions about StartLnk. Learn how to join startups, find co-founders, discover internships, and grow your startup network in Pakistan."
      canonical="https://startlnk.xyz/faq"
      og={{
        title: "FAQ | StartLnk",
        description: "Everything you need to know about StartLnk.",
        url: "https://startlnk.xyz/faq",
      }}
      twitter={{
        title: "FAQ | StartLnk",
        description: "Everything you need to know about StartLnk.",
      }}
      schema={{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.answer },
        })),
      }}
    />

    <PageLayout
      title="Frequently asked questions"
      lede="How joining works, what it costs, and how founders and collaborators settle terms between themselves."
      containerSize="narrow"
    >
      <Container size="narrow">
        <div className={styles.list}>
          {faqs.map((faq, index) => (
            <details
              key={faq.question}
              className={styles.item}
              /* The first answer is open so the page never reads as a wall of
                 closed rows with nothing to show. */
              open={index === 0}
            >
              <summary className={styles.question}>
                {faq.question}
                <span className={styles.sign} aria-hidden="true" />
              </summary>
              <p className={styles.answer}>{faq.answer}</p>
            </details>
          ))}
        </div>

        <div className={styles.more}>
          <p className={styles.moreText}>
            Still stuck on something that isn&apos;t here?
          </p>
          <Button to="/contact" variant="secondary">
            Contact us
          </Button>
        </div>
      </Container>
    </PageLayout>
  </>
);

export default FAQ;
