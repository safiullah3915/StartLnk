import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { Navbar } from "../../components/Navbar/Navbar";
import { Footer } from "../../components/Footer/Footer";
import ResultsState, { CardSkeletonGrid } from "../../components/ResultsState/ResultsState";
import { Badge, Button, Chip, Container, Input } from "../../components/ui";
import useDarkSurface from "../../hooks/useDarkSurface";
import cn from "../../utils/cn";
import { positionAPI, startupAPI } from "../../utils/apiServices";
import styles from "./PositionManagement.module.css";

const EARN_THROUGH = ["Equity-Based", "Revenue Share", "Paid", "Unpaid", "Hybrid"];

const TIME_COMMITMENT = [
  "Full-Time",
  "Part-Time",
  "Few Hours Daily",
  "Weekend Only",
  "Flexible",
  "Occasional",
  "Short-Term",
];

const EMPTY_POSITION = {
  title: "",
  description: "",
  requirements: "",
  earn_through: "",
  time_commitment: "",
};

const TIPS = [
  {
    name: "Be specific",
    body: "Name the actual work. “Build our payments integration” tells a candidate more than “Backend Developer” ever will.",
  },
  {
    name: "Say what they get",
    body: "Equity, revenue share, cash, or the learning itself — state it up front. Vagueness here is the main reason good applicants drop out.",
  },
  {
    name: "Be honest about hours",
    body: "Someone who can give you eight hours a week and knows that's enough will outlast someone who expected a side project and found a job.",
  },
];

const CloseIcon = (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M18 6 6 18M6 6l12 12"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

const formatDate = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleDateString();
};

/* One card for both states. The original repeated this markup twice —
   once under Active, once under Closed — so a change to either drifted. */
function PositionCard({ position, onClose }) {
  const active = Boolean(position.is_active);

  return (
    <article className={cn(styles.card, !active && styles.cardClosed)}>
      <div className={styles.cardHead}>
        <h3 className={styles.cardTitle}>{position.title}</h3>
        <Badge tone={active ? "success" : "neutral"} dot>
          {active ? "Active" : "Closed"}
        </Badge>
      </div>

      {position.description && <p className={styles.desc}>{position.description}</p>}

      {(position.earn_through || position.time_commitment) && (
        <div className={styles.terms}>
          {position.earn_through && <Badge tone="neutral">{position.earn_through}</Badge>}
          {position.time_commitment && (
            <Badge tone="neutral">{position.time_commitment}</Badge>
          )}
        </div>
      )}

      {position.requirements && (
        <div className={styles.req}>
          <span className={styles.reqLabel}>Requirements</span>
          <p className={styles.reqText}>{position.requirements}</p>
        </div>
      )}

      <div className={styles.stats}>
        <div>
          <span className={styles.statLabel}>Applications</span>
          <span className={styles.statValue}>{position.applications_count || 0}</span>
        </div>
        <div>
          <span className={styles.statLabel}>Posted</span>
          <span className={styles.statValue}>{formatDate(position.created_at)}</span>
        </div>
      </div>

      <div className={styles.actions}>
        <Button
          to={`/positions/${position.id}/applications`}
          variant="secondary"
          size="sm"
        >
          View applications
        </Button>
        {active && (
          <Button variant="ghost" size="sm" onClick={() => onClose(position)}>
            Close role
          </Button>
        )}
      </div>
    </article>
  );
}

const PositionManagement = () => {
  useDarkSurface();

  const { startupId } = useParams();
  const navigate = useNavigate();

  const [positions, setPositions] = useState([]);
  const [startup, setStartup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [working, setWorking] = useState(false);
  const [creating, setCreating] = useState(false);
  const [closeTarget, setCloseTarget] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newPosition, setNewPosition] = useState(EMPTY_POSITION);

  const loadPositions = useCallback(async () => {
    try {
      setLoading(true);
      setFailed(false);

      const response = await positionAPI.getStartupPositions(startupId);
      let startupData = null;

      if (response.data?.positions) {
        setPositions(response.data.positions || []);
        startupData = response.data.startup;
        setStartup(startupData);
      } else if (Array.isArray(response.data)) {
        setPositions(response.data);
        try {
          const startupResponse = await startupAPI.getStartup(startupId);
          startupData = startupResponse.data;
          setStartup(startupData);
        } catch (err) {
          console.error("Failed to load startup details:", err);
        }
      } else {
        setPositions([]);
      }

      // Positions belong to collaboration listings only.
      if (startupData && startupData.type === "marketplace") {
        toast.error("Positions are only for collaboration startups.");
        navigate("/dashboard");
      }
    } catch (error) {
      console.error("Failed to load positions:", error);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [startupId, navigate]);

  useEffect(() => {
    loadPositions();
  }, [loadPositions]);

  const setField = (name, value) =>
    setNewPosition((prev) => ({ ...prev, [name]: value }));

  const handleInputChange = (e) => setField(e.target.name, e.target.value);

  const handleCreatePosition = async (e) => {
    e.preventDefault();

    if (
      !newPosition.title.trim() ||
      !newPosition.description.trim() ||
      !newPosition.earn_through ||
      !newPosition.time_commitment
    ) {
      toast.error("Add a title, a description, and both terms.");
      return;
    }

    setCreating(true);
    try {
      await positionAPI.createPosition(startupId, newPosition);
      toast.success("Position posted.");
      setNewPosition(EMPTY_POSITION);
      setShowCreate(false);
      loadPositions();
    } catch (error) {
      console.error("Failed to create position:", error);
      toast.error("Couldn't post the position. Please try again.");
    } finally {
      setCreating(false);
    }
  };

  const confirmClose = async () => {
    if (!closeTarget) return;
    setWorking(true);
    try {
      await positionAPI.closePosition(closeTarget.id);
      toast.success("Position closed.");
      setCloseTarget(null);
      loadPositions();
    } catch (error) {
      console.error("Failed to close position:", error);
      toast.error("Couldn't close the position. Please try again.");
    } finally {
      setWorking(false);
    }
  };

  const active = positions.filter((p) => p.is_active);
  const closed = positions.filter((p) => !p.is_active);

  /* `.substring` on a missing description threw and blanked the page. */
  const blurb = startup?.description
    ? `${startup.description.slice(0, 150)}${startup.description.length > 150 ? "…" : ""}`
    : null;

  return (
    <div className={styles.page}>
      <Navbar />

      <main className={styles.body}>
        <Container>
          <div className={styles.head}>
            <div className={styles.headText}>
              <h1 className={styles.title}>Positions</h1>
              {startup?.title && <p className={styles.startupName}>{startup.title}</p>}
              {blurb && <p className={styles.startupDesc}>{blurb}</p>}
            </div>
            {!loading && !failed && (
              <Button onClick={() => setShowCreate(true)}>Post a position</Button>
            )}
          </div>

          {loading ? (
            <CardSkeletonGrid count={4} />
          ) : failed ? (
            <ResultsState
              variant="error"
              title="Couldn't load these positions"
              body="Something went wrong on the way. Try again in a moment."
              action={<Button onClick={loadPositions}>Try again</Button>}
            />
          ) : positions.length === 0 ? (
            <ResultsState
              variant="empty"
              title="No positions yet"
              body="Post a role and it shows up on the Collaboration page, where people can apply to it."
              action={<Button onClick={() => setShowCreate(true)}>Post a position</Button>}
            />
          ) : (
            <>
              <p className={styles.counts}>
                <span>
                  <span className={styles.countNum}>{active.length}</span> active
                </span>
                <span>
                  <span className={styles.countNum}>{closed.length}</span> closed
                </span>
              </p>

              {active.length > 0 && (
                <section className={styles.group}>
                  <h2 className={styles.groupTitle}>Open</h2>
                  <div className={styles.grid}>
                    {active.map((p) => (
                      <PositionCard key={p.id} position={p} onClose={setCloseTarget} />
                    ))}
                  </div>
                </section>
              )}

              {closed.length > 0 && (
                <section className={styles.group}>
                  <h2 className={styles.groupTitle}>Closed</h2>
                  <div className={styles.grid}>
                    {closed.map((p) => (
                      <PositionCard key={p.id} position={p} onClose={setCloseTarget} />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}

          <section className={styles.tips}>
            <h2 className={styles.tipsTitle}>Writing a role people apply to</h2>
            <div className={styles.tipGrid}>
              {TIPS.map((tip) => (
                <div key={tip.name}>
                  <h3 className={styles.tipName}>{tip.name}</h3>
                  <p className={styles.tipBody}>{tip.body}</p>
                </div>
              ))}
            </div>
          </section>
        </Container>
      </main>

      <Footer />

      {/* ── Create ──────────────────────────────────────────────────────── */}
      {showCreate && (
        <div
          className={styles.overlay}
          onClick={() => !creating && setShowCreate(false)}
        >
          <div
            className={styles.dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="sl-new-position"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.dialogHead}>
              <h2 className={styles.dialogTitle} id="sl-new-position">
                Post a position
              </h2>
              <button
                type="button"
                className={styles.dialogClose}
                onClick={() => setShowCreate(false)}
                aria-label="Close"
              >
                {CloseIcon}
              </button>
            </div>

            <form onSubmit={handleCreatePosition} className={styles.dialogForm}>
              <div className={cn(styles.dialogBody, styles.fields)}>
                <Input
                  label="Title"
                  type="text"
                  name="title"
                  value={newPosition.title}
                  onChange={handleInputChange}
                  placeholder="Founding engineer"
                  required
                />

                <div className={styles.pair}>
                  <Input
                    label="What they'll do"
                    multiline
                    rows={3}
                    name="description"
                    value={newPosition.description}
                    onChange={handleInputChange}
                    placeholder="The work, and what the first few months look like."
                    required
                  />

                  <Input
                    label="Requirements"
                    optional
                    multiline
                    rows={3}
                    name="requirements"
                    value={newPosition.requirements}
                    onChange={handleInputChange}
                    placeholder="Skills and experience that actually matter here."
                  />
                </div>

                <div className={styles.pair}>
                  <div>
                    <span className={styles.fieldLabel}>
                      What they earn<span className={styles.reqMark}>*</span>
                    </span>
                    <div className={styles.chips}>
                      {EARN_THROUGH.map((option) => (
                        <Chip
                          key={option}
                          label={option}
                          selected={newPosition.earn_through === option}
                          onClick={() => setField("earn_through", option)}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className={styles.fieldLabel}>
                      Time commitment<span className={styles.reqMark}>*</span>
                    </span>
                    <div className={styles.chips}>
                      {TIME_COMMITMENT.map((option) => (
                        <Chip
                          key={option}
                          label={option}
                          selected={newPosition.time_commitment === option}
                          onClick={() => setField("time_commitment", option)}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className={styles.dialogActions}>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setShowCreate(false)}
                  disabled={creating}
                >
                  Cancel
                </Button>
                <Button type="submit" loading={creating}>
                  Post position
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Close confirmation ──────────────────────────────────────────── */}
      {closeTarget && (
        <div
          className={styles.overlay}
          onClick={() => !working && setCloseTarget(null)}
        >
          <div
            className={cn(styles.dialog, styles.dialogSm)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="sl-close-position"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.dialogHead}>
              <h2 className={styles.dialogTitle} id="sl-close-position">
                Close this position?
              </h2>
            </div>

            <div className={styles.dialogBody}>
              <p className={styles.dialogText}>
                “{closeTarget.title}” stops accepting applications. The ones
                already in stay where they are.
              </p>
              <p className={styles.dialogWarn}>
                A closed position cannot be reopened.
              </p>
            </div>

            <div className={styles.dialogActions}>
              <Button
                variant="secondary"
                onClick={() => setCloseTarget(null)}
                disabled={working}
              >
                Keep it open
              </Button>
              <Button variant="danger" onClick={confirmClose} loading={working}>
                Close position
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PositionManagement;
