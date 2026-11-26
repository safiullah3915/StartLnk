import React from "react";
import styles from "./Roles.module.css";
import { Button, Container, Section } from "../../../components/ui";

export default function Roles() {
  return (
    <Section divided>
      <Container>
        <div className={styles.head}>
          <h2 className={styles.title}>Three ways in.</h2>
          <p className={styles.lede}>
            You pick a role when you sign up, and the rest of StartLnk adapts to
            it — what you see, what you can post, and who can reach you.
          </p>
        </div>

        <div className={styles.pair}>
          <article className={styles.card}>
            <p className={styles.who}>For founders</p>
            <h3 className={styles.cardTitle}>
              Post the role you can&apos;t afford to hire for yet.
            </h3>
            <p className={styles.cardBody}>
              List your startup with its stage, industry and team size, then
              open positions against it. Applicants arrive with their skills and
              intent already on file.
            </p>

            <div className={styles.list}>
              <p className={styles.item}>Open and close positions as you go</p>
              <p className={styles.item}>Review applications per position</p>
              <p className={styles.item}>Message candidates without leaving the app</p>
            </div>

            <div className={styles.cardAction}>
              <Button to="/createstartup" variant="primary">
                List your startup
              </Button>
            </div>
          </article>

          <article className={styles.card}>
            <p className={styles.who}>For builders</p>
            <h3 className={styles.cardTitle}>
              Join early, before the job exists.
            </h3>
            <p className={styles.cardBody}>
              Browse open roles by business model, industry, stage and team
              size. Every listing states what you earn through and how much time
              it asks for, so there&apos;s no guessing.
            </p>

            <div className={styles.list}>
              <p className={styles.item}>Filter by stage and commitment</p>
              <p className={styles.item}>Apply once per startup, track status</p>
              <p className={styles.item}>Save the ones you&apos;re not ready for</p>
            </div>

            <div className={styles.cardAction}>
              <Button to="/collaboration" variant="secondary">
                Browse open roles
              </Button>
            </div>
          </article>
        </div>

        <aside className={styles.strip}>
          <div className={styles.stripText}>
            <h3 className={styles.stripTitle}>For investors</h3>
            <p className={styles.stripBody}>
              A marketplace view of startups that are raising or selling, with
              revenue, profit and asking price stated on the card.
            </p>
          </div>
          <div className={styles.stripAction}>
            <Button to="/signup" variant="secondary">
              Request investor access
            </Button>
          </div>
        </aside>
      </Container>
    </Section>
  );
}
