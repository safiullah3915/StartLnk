import React from "react";
import styles from "./Preview.module.css";
import cn from "../../../utils/cn";
import { Badge, Container, Section } from "../../../components/ui";

/* Filter values lifted from the real Collaboration filter lists so the
   preview shows the product's actual vocabulary. */
const CHIPS = [
  { label: "All industries", on: false },
  { label: "Fintech", on: true },
  { label: "AI / ML", on: false },
  { label: "EdTech", on: false },
  { label: "SaaS", on: true },
  { label: "Marketplace", on: false },
  { label: "2–5 people", on: false },
];

/* Role types and industries only — no company is named, so nothing here reads
   as a live listing. */
const TILES = [
  {
    title: "Founding engineer",
    meta: "Fintech · SaaS",
    stage: "MVP built",
    facts: [
      { label: "Earn through", value: "Equity" },
      { label: "Commitment", value: "Part-time" },
    ],
  },
  {
    title: "Product designer",
    meta: "EdTech · Subscription",
    stage: "Early traction",
    facts: [
      { label: "Earn through", value: "Equity" },
      { label: "Commitment", value: "Flexible" },
    ],
  },
  {
    title: "Growth lead",
    meta: "Marketplace · Remote",
    stage: "Idea",
    facts: [
      { label: "Earn through", value: "Equity + stipend" },
      { label: "Commitment", value: "Full-time" },
    ],
  },
];

const SearchIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.35-4.35" />
  </svg>
);

export default function Preview() {
  return (
    <Section divided>
      <Container>
        <div className={styles.head}>
          <h2 className={styles.title}>Filter for the risk you want.</h2>
          <p className={styles.lede}>
            Business model, industry, stage and team size are all filters, not
            free text — so narrowing a hundred listings down to the four worth
            reading takes a couple of clicks.
          </p>
        </div>

        {/* Decorative interface sample: a still of the browse screen. */}
        <div className={styles.frame} aria-hidden="true">
          <div className={styles.toolbar}>
            <div className={styles.search}>
              {SearchIcon}
              <span>Search roles by title, description or company</span>
            </div>
            <div className={styles.results}>
              <span className={styles.resultsValue}>24</span>
              <span>results</span>
            </div>
          </div>

          <div className={styles.chips}>
            {CHIPS.map((chip) => (
              <span
                key={chip.label}
                className={cn(styles.chip, chip.on && styles.chipOn)}
              >
                {chip.label}
              </span>
            ))}
          </div>

          <div className={styles.grid}>
            {TILES.map((tile) => (
              <div key={tile.title} className={styles.tile}>
                <div className={styles.tileTop}>
                  <div>
                    <p className={styles.tileTitle}>{tile.title}</p>
                    <p className={styles.tileMeta}>{tile.meta}</p>
                  </div>
                  <Badge tone="signal">{tile.stage}</Badge>
                </div>

                <div className={styles.tileFacts}>
                  {tile.facts.map((fact) => (
                    <div key={fact.label} className={styles.tileFact}>
                      <span className={styles.tileFactLabel}>{fact.label}</span>
                      <span className={styles.tileFactValue}>{fact.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}
