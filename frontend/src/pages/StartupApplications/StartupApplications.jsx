import React, { useState, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { toast } from "react-toastify";
import { Navbar } from "../../components/Navbar/Navbar";
import { Footer } from "../../components/Footer/Footer";
import ApplicantCard from "../../components/ApplicantCard/ApplicantCard";
import ResultsState, { CardSkeletonGrid } from "../../components/ResultsState/ResultsState";
import { Badge, Button, Container } from "../../components/ui";
import useDarkSurface from "../../hooks/useDarkSurface";
import { startupAPI, applicationAPI } from "../../utils/apiServices";
import styles from "./StartupApplications.module.css";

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

const StartupApplications = () => {
  useDarkSurface();

  const { startupId } = useParams();

  const [applications, setApplications] = useState([]);
  const [startup, setStartup] = useState(null);
  const [grouped, setGrouped] = useState({});
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [working, setWorking] = useState(false);

  const loadApplications = useCallback(async () => {
    try {
      setLoading(true);
      setFailed(false);

      const response = await startupAPI.getStartupApplications(startupId);
      const apps = response.data.applications || [];
      setApplications(apps);
      setStartup(response.data.startup);

      setGrouped(
        apps.reduce((acc, app) => {
          const positionId = app.position?.id;
          if (!positionId) return acc;
          if (!acc[positionId]) {
            acc[positionId] = { position: app.position, applications: [] };
          }
          acc[positionId].applications.push(app);
          return acc;
        }, {})
      );
    } catch (error) {
      console.error("Failed to load applications:", error);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [startupId]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const runAction = async () => {
    if (!confirm) return;
    const { applicationId, action } = confirm;
    setWorking(true);

    try {
      if (action === "approve") {
        await applicationAPI.approveApplication(applicationId);
        toast.success("Application approved.");
      } else {
        await applicationAPI.declineApplication(applicationId);
        toast.success("Application declined.");
      }
      setConfirm(null);
      loadApplications();
    } catch (error) {
      toast.error(
        error.response?.data?.detail ||
          `Couldn't ${action} this application. Please try again.`
      );
    } finally {
      setWorking(false);
    }
  };

  const groups = Object.entries(grouped);

  return (
    <div className={styles.page}>
      <Navbar />

      <main className={styles.body}>
        <Container>
          <Link to="/startups-with-applications" className={styles.back}>
            {BackIcon}
            All startups
          </Link>

          <h1 className={styles.title}>
            {startup?.title ? `Applications to ${startup.title}` : "Applications"}
          </h1>
          <p className={styles.lede}>
            {applications.length === 1
              ? "1 application across your open roles."
              : `${applications.length} applications across your open roles.`}
          </p>

          <div id="results" className={styles.results}>
            {loading ? (
              <CardSkeletonGrid count={3} />
            ) : failed ? (
              <ResultsState
                variant="error"
                title="Couldn't load these applications"
                body="Something went wrong on the way. Try again in a moment."
                action={<Button onClick={loadApplications}>Try again</Button>}
              />
            ) : groups.length === 0 ? (
              <ResultsState
                variant="people"
                title="No applications yet"
                body="Once someone applies to one of your positions, they show up here grouped by role."
              />
            ) : (
              groups.map(([positionId, group]) => {
                const filled = group.applications.some(
                  (app) => app.status === "approved"
                );

                return (
                  <section key={positionId} className={styles.group}>
                    <div className={styles.groupHead}>
                      <div className={styles.groupTitleRow}>
                        <h2 className={styles.groupTitle}>
                          {group.position?.title || "Position"}
                        </h2>
                        {filled && <Badge tone="success">Filled</Badge>}
                        <span className={styles.groupCount}>
                          {group.applications.length}
                          {group.applications.length === 1
                            ? " applicant"
                            : " applicants"}
                        </span>
                      </div>
                      <Link
                        to={`/positions/${positionId}/applications`}
                        className={styles.groupLink}
                      >
                        Open this role
                      </Link>
                    </div>

                    <div className={styles.list}>
                      {group.applications.map((application) => (
                        <ApplicantCard
                          key={application.id}
                          application={application}
                          filled={filled}
                          onDecide={(action, app, name) =>
                            setConfirm({ applicationId: app.id, action, name })
                          }
                        />
                      ))}
                    </div>
                  </section>
                );
              })
            )}
          </div>
        </Container>
      </main>

      <Footer />

      {confirm && (
        <div className={styles.overlay} onClick={() => !working && setConfirm(null)}>
          <div
            className={styles.dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="sl-confirm-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className={styles.dialogTitle} id="sl-confirm-title">
              {confirm.action === "approve"
                ? `Approve ${confirm.name}?`
                : `Decline ${confirm.name}?`}
            </h2>
            <p className={styles.dialogBody}>
              {confirm.action === "approve"
                ? "This fills the role. The other applicants for it can no longer be approved."
                : "They'll see that their application wasn't taken forward."}
            </p>

            <div className={styles.dialogActions}>
              <Button
                variant="secondary"
                onClick={() => setConfirm(null)}
                disabled={working}
              >
                Cancel
              </Button>
              <Button
                variant={confirm.action === "approve" ? "primary" : "danger"}
                onClick={runAction}
                loading={working}
              >
                {confirm.action === "approve" ? "Approve" : "Decline"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StartupApplications;
