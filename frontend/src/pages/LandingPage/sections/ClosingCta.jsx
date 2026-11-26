import React from "react";
import styles from "./ClosingCta.module.css";
import { Button, Container, Section } from "../../../components/ui";

export default function ClosingCta() {
  return (
    <Section spacing="tight">
      <Container>
        <div className={styles.band}>
          <h2 className={styles.title}>Start with one conversation.</h2>
          <p className={styles.body}>
            Create an account, pick whether you&apos;re building, joining or
            backing, and you&apos;ll see the listings that match within a
            minute.
          </p>

          <div className={styles.actions}>
            <Button to="/signup" variant="primary" size="lg">
              Create your account
            </Button>
            <Button to="/collaboration" variant="secondary" size="lg">
              Look around first
            </Button>
          </div>

          <p className={styles.note}>Free to join. Sign in with Google.</p>
        </div>
      </Container>
    </Section>
  );
}
