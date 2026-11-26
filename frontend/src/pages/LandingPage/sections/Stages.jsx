import React from "react";
import styles from "./Stages.module.css";
import { Container, Section } from "../../../components/ui";

/* The seven phases a startup can be listed under, matching the `phases` filter
   in Collaboration.jsx. Each note says what a startup at that point is usually
   looking for, which is the part a prospective joiner actually needs. */
const STAGES = [
  { name: "Idea", note: "A thesis and a co-founder search." },
  { name: "Pre-MVP", note: "Scoping the first build." },
  { name: "MVP built", note: "Something to show, hunting first users." },
  { name: "Early traction", note: "Users arriving, process still manual." },
  { name: "Product-market fit", note: "Demand outpacing the team." },
  { name: "Growth", note: "Hiring ahead of revenue." },
  { name: "Fundraising", note: "Open to investors." },
];

export default function Stages() {
  return (
    <Section divided>
      <Container>
        <div className={styles.head}>
          <h2 className={styles.title}>
            Every listing says what stage it&apos;s at.
          </h2>
          <p className={styles.lede}>
            Joining a startup at the idea stage is a different decision from
            joining one that&apos;s raising. StartLnk puts that on the card, so
            you can filter for the risk you actually want.
          </p>
        </div>

        <ol className={styles.track}>
          {STAGES.map((stage) => (
            <li key={stage.name} className={styles.step}>
              <span className={styles.node} aria-hidden="true" />
              <span className={styles.stepName}>{stage.name}</span>
              <span className={styles.stepNote}>{stage.note}</span>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}
