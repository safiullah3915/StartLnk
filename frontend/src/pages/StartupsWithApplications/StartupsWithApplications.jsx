import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Navbar } from "../../components/Navbar/Navbar";
import { Footer } from "../../components/Footer/Footer";
import ResultsState, { CardSkeletonGrid } from "../../components/ResultsState/ResultsState";
import { Badge, Button, Container } from "../../components/ui";
import useDarkSurface from "../../hooks/useDarkSurface";
import formatLabel from "../../utils/formatLabel";
import { userAPI } from "../../utils/apiServices";
import { getStartupDetailPath, normalizeId } from "../../utils/idUtils";
import styles from "./StartupsWithApplications.module.css";

const BackIcon = (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M19 12H5m7 7-7-7 7-7"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const StartupsWithApplications = () => {
  useDarkSurface();

  const [startups, setStartups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const loadStartups = useCallback(async () => {
    try {
      setLoading(true);
      setFailed(false);

      const response = await userAPI.getUserStartupsWithApplications();
      const results = response.data.results || [];

      // The endpoint can return a startup once per application.
      const seen = new Set();
      setStartups(
        results.filter((s) => {
          if (seen.has(s.id)) return false;
          seen.add(s.id);
          return true;
        })
      );
    } catch (error) {
      console.error("Failed to load startups:", error);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStartups();
  }, [loadStartups]);

  const total = startups.reduce((n, s) => n + (s.applications_count || 0), 0);

  return (
    <div className={styles.page}>
      <Navbar />

      <main className={styles.body}>
        <Container>
          <Link to="/dashboard" className={styles.back}>
            {BackIcon}
            Dashboard
          </Link>

          <h1 className={styles.title}>Applications</h1>
          <p className={styles.lede}>
            {total === 0
              ? "Everyone who has applied to your startups shows up here."
              : total === 1
              ? "1 person is waiting on you."
              : `${total} people are waiting on you.`}
          </p>

          <div id="results" className={styles.results}>
            {loading ? (
              <CardSkeletonGrid count={3} />
            ) : failed ? (
              <ResultsState
                variant="error"
                title="Couldn't load your startups"
                body="Something went wrong on the way. Try again in a moment."
                action={<Button onClick={loadStartups}>Try again</Button>}
              />
            ) : startups.length === 0 ? (
              <ResultsState
                variant="people"
                title="No applications yet"
                body="Post a position on one of your startups and share it — applications land here."
                action={<Button to="/dashboard">Go to your startups</Button>}
              />
            ) : (
              <div className={styles.grid}>
                {startups.map((startup) => {
                  const id = normalizeId(startup.id);
                  const count = startup.applications_count || 0;

                  return (
                    <article key={startup.id} className={styles.card}>
                      <div className={styles.head}>
                        <h2 className={styles.name}>{startup.title}</h2>
                        <div className={styles.count}>
                          <span className={styles.countNum}>{count}</span>
                          <span className={styles.countLabel}>
                            {count === 1 ? "application" : "applications"}
                          </span>
                        </div>
                      </div>

                      {/* `.substring` on a missing description used to throw. */}
                      {startup.description && (
                        <p className={styles.desc}>{startup.description}</p>
                      )}

                      <div className={styles.tags}>
                        {startup.category && (
                          <Badge tone="neutral">{formatLabel(startup.category)}</Badge>
                        )}
                        {startup.type && (
                          <Badge tone="neutral">{formatLabel(startup.type)}</Badge>
                        )}
                      </div>

                      <div className={styles.actions}>
                        {/* Review leads to an empty page when nobody has
                            applied, so it only appears when there's something
                            to review. */}
                        {count > 0 && (
                          <Button to={`/startups/${id}/applications`} size="sm">
                            Review
                          </Button>
                        )}
                        <Button
                          to={getStartupDetailPath(id)}
                          variant={count > 0 ? "secondary" : "primary"}
                          size="sm"
                        >
                          View startup
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </Container>
      </main>

      <Footer />
    </div>
  );
};

export default StartupsWithApplications;
