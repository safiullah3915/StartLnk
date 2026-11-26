import React, { useState, useEffect, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { Navbar } from "../../components/Navbar/Navbar";
import { Footer } from "../../components/Footer/Footer";
import Pagination from "../../components/Pagination/Pagination";
import ResultsState, { CardSkeletonGrid } from "../../components/ResultsState/ResultsState";
import ApplicantCard from "../../components/ApplicantCard/ApplicantCard";
import { Badge, Button, Container } from "../../components/ui";
import useDarkSurface from "../../hooks/useDarkSurface";
import { positionAPI, applicationAPI } from "../../utils/apiServices";
import styles from "./PositionApplications.module.css";

const PER_PAGE = 5;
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

const PositionApplications = () => {
  useDarkSurface();

  const { positionId } = useParams();
  const navigate = useNavigate();

  const [applications, setApplications] = useState([]);
  const [position, setPosition] = useState(null);
  const [startup, setStartup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [working, setWorking] = useState(false);
  const [page, setPage] = useState(1);

  const loadApplications = useCallback(async () => {
    try {
      setLoading(true);
      setFailed(false);
      const response = await positionAPI.getPositionApplications(positionId);
      setApplications(response.data.applications || []);
      setPosition(response.data.position);
      setStartup(response.data.startup);
    } catch (error) {
      console.error("Failed to load applications:", error);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [positionId]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const runAction = async () => {
    if (!confirm) return;
    const { applicationId, action } = confirm;
    setWorking(true);

    try {
      if (action === "approve") {
        const response = await applicationAPI.approveApplication(applicationId);
        toast.success("Approved. Opening the chat…");
        const conversationId = response.data?.conversation_id;
        setTimeout(
          () =>
            navigate(
              conversationId ? `/message?conversation=${conversationId}` : "/message"
            ),
          1000
        );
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

  const filled = applications.some((app) => app.status === "approved");
  const totalPages = Math.max(1, Math.ceil(applications.length / PER_PAGE));
  const rows = applications.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <div className={styles.page}>
      <Navbar />

      <main className={styles.body}>
        <Container>
          {startup?.id && (
            <Link to={`/startups/${startup.id}/applications`} className={styles.back}>
              {BackIcon}
              All applications for {startup.title || "this startup"}
            </Link>
          )}

          <div className={styles.titleRow}>
            <h1 className={styles.title}>{position?.title || "Applications"}</h1>
            {filled && <Badge tone="success">Filled</Badge>}
          </div>
          <p className={styles.lede}>
            {applications.length === 1
              ? "1 person has applied."
              : `${applications.length} people have applied.`}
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
            ) : applications.length === 0 ? (
              <ResultsState
                variant="people"
                title="Nobody has applied yet"
                body="This role is live on the Collaboration page. Applications land here as they come in."
              />
            ) : (
              <>
                <div className={styles.list}>
                  {rows.map((application) => (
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

                <Pagination
                  page={page}
                  totalPages={totalPages}
                  onChange={setPage}
                  scrollTargetId="results"
                />
              </>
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
                ? "This fills the role and opens a conversation with them. The other applicants can no longer be approved."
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

export default PositionApplications;
