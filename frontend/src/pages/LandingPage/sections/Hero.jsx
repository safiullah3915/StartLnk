import React from "react";
import styles from "./Hero.module.css";
import cn from "../../../utils/cn";
import { Badge, Button, Container } from "../../../components/ui";

/* Counts taken from the platform's own filter taxonomy (see Collaboration and
   SearchStartups) rather than invented traction figures. If those lists
   change, update these to match. */
const COVERAGE = [
  { value: "6", label: "Business models" },
  { value: "12", label: "Industries" },
  { value: "7", label: "Startup stages" },
  { value: "3", label: "Ways to join" },
];

/* A UI sample of the product's core object. Role types and industries are
   real; no company is named, so these never read as live listings. */
const SAMPLE_ROLES = [
  {
    title: "Founding engineer",
    meta: "Fintech · Karachi or remote",
    stage: "MVP built",
    facts: [
      { label: "Earn through", value: "Equity" },
      { label: "Commitment", value: "Part-time" },
      { label: "Team size", value: "2–5" },
    ],
    tone: "lead",
  },
  {
    title: "Growth lead",
    meta: "Marketplace · Remote",
    stage: "Early traction",
    facts: [
      { label: "Earn through", value: "Equity + stipend" },
      { label: "Commitment", value: "Flexible" },
      { label: "Team size", value: "6–10" },
    ],
    tone: "muted",
  },
];

function Lattice() {
  // A sparse node graph echoing the logo mark. Decorative, so it is hidden
  // from assistive technology.
  const nodes = [
    [12, 22], [28, 12], [44, 28], [34, 46], [58, 18], [72, 36],
    [62, 56], [86, 24], [78, 62], [50, 70], [24, 60], [90, 48],
  ];
  const edges = [
    [0, 1], [1, 2], [2, 3], [1, 4], [4, 5], [5, 6], [4, 7],
    [7, 11], [5, 11], [6, 8], [8, 11], [3, 9], [9, 6], [3, 10], [10, 0],
  ];

  return (
    <svg
      className={styles.lattice}
      viewBox="0 0 100 80"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <g stroke="rgba(148, 163, 255, 0.28)" strokeWidth="0.15">
        {edges.map(([a, b]) => (
          <line
            key={`${a}-${b}`}
            x1={nodes[a][0]}
            y1={nodes[a][1]}
            x2={nodes[b][0]}
            y2={nodes[b][1]}
          />
        ))}
      </g>
      <g fill="rgba(165, 180, 255, 0.5)">
        {nodes.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 4 === 0 ? 0.65 : 0.4} />
        ))}
      </g>
    </svg>
  );
}

export default function Hero() {
  return (
    <header className={styles.hero}>
      <div className={styles.backdrop} aria-hidden="true" />
      <Lattice />

      <Container>
        <div className={styles.grid}>
          <div className={styles.copy}>
            <h1 className={cn(styles.headline, styles.reveal, styles.d1)}>
              Build the team before you build the company.
            </h1>

            <p className={cn(styles.sub, styles.reveal, styles.d2)}>
              StartLnk is where Pakistan&apos;s founders meet the engineers,
              designers and operators who want in early — and the investors who
              back them. Roles here are paid in equity and conviction, listed
              with the stage and commitment stated up front.
            </p>

            <div className={cn(styles.actions, styles.reveal, styles.d3)}>
              <Button to="/collaboration" variant="primary" size="lg">
                Find a role
              </Button>
              <Button to="/createstartup" variant="secondary" size="lg">
                List your startup
              </Button>
            </div>

            <dl className={cn(styles.coverage, styles.reveal, styles.d4)}>
              {COVERAGE.map((item) => (
                <div key={item.label} className={styles.coverageItem}>
                  <dt className={styles.coverageLabel}>{item.label}</dt>
                  <dd className={styles.coverageValue}>{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className={cn(styles.stack, styles.reveal, styles.d3)}>
            <p className={styles.stackLabel}>How a role appears on StartLnk</p>

            {SAMPLE_ROLES.map((role) => (
              <article
                key={role.title}
                className={cn(
                  styles.roleCard,
                  role.tone === "lead" && styles.roleCardLead,
                  role.tone === "muted" && styles.roleCardMuted
                )}
              >
                <div className={styles.roleTop}>
                  <div>
                    <h2 className={styles.roleTitle}>{role.title}</h2>
                    <p className={styles.roleMeta}>{role.meta}</p>
                  </div>
                  <Badge tone="signal">{role.stage}</Badge>
                </div>

                <div className={styles.roleFacts}>
                  {role.facts.map((fact) => (
                    <div key={fact.label} className={styles.fact}>
                      <span className={styles.factLabel}>{fact.label}</span>
                      <span className={styles.factValue}>{fact.value}</span>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </Container>
    </header>
  );
}
