import React from "react";
import PropTypes from "prop-types";
import styles from "./LegalPage.module.css";
import PageLayout from "./PageLayout";
import SEOHead from "../SEOHead/SEOHead";
import { Container } from "../ui";

/**
 * Shared renderer for Privacy and Terms, which have the same shape: a title,
 * a lede, and a list of numbered clauses.
 */
export default function LegalPage({
  title,
  lede,
  updated,
  sections,
  footNote,
  seo,
}) {
  return (
    <>
      {seo && <SEOHead {...seo} />}

      <PageLayout
        title={title}
        lede={lede}
        meta={updated ? `Last updated ${updated}` : undefined}
        containerSize="narrow"
      >
        <Container size="narrow">
          <div className={styles.sections}>
            {sections.map((section, index) => {
              const id = `clause-${index + 1}`;
              return (
                <section key={id} className={styles.section}>
                  <span className={styles.number} aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h2 className={styles.title} id={id}>
                    {section.title}
                  </h2>
                  <p className={styles.content}>{section.content}</p>
                </section>
              );
            })}

            {footNote && <p className={styles.footNote}>{footNote}</p>}
          </div>
        </Container>
      </PageLayout>
    </>
  );
}

LegalPage.propTypes = {
  title: PropTypes.string.isRequired,
  lede: PropTypes.node,
  updated: PropTypes.string,
  sections: PropTypes.arrayOf(
    PropTypes.shape({
      title: PropTypes.string.isRequired,
      content: PropTypes.node.isRequired,
    })
  ).isRequired,
  footNote: PropTypes.node,
  seo: PropTypes.object,
};
