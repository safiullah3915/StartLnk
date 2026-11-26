import React, { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../../contexts/AuthContext";
import { Navbar } from "../../components/Navbar/Navbar";
import { Footer } from "../../components/Footer/Footer";
import Pagination from "../../components/Pagination/Pagination";
import { Badge, Button, Container } from "../../components/ui";
import useDarkSurface from "../../hooks/useDarkSurface";
import { firstName } from "../../utils/displayName";
import formatLabel from "../../utils/formatLabel";
import styles from "./Dashboard.module.css";
import { userAPI, positionAPI } from "../../utils/apiServices";
import apiClient from "../../utils/axiosConfig";
import { getStartupDetailPath } from "../../utils/idUtils";

const APPLICATIONS_PER_PAGE = 5;
const POSITIONS_PER_PAGE = 3;
const STARTUPS_PER_PAGE = 4;

const formatDate = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleDateString();
};

/* Application status → badge tone. */
const STATUS_TONE = {
  approved: "success",
  rejected: "danger",
  withdrawn: "neutral",
};

/* Verification status. The original rendered these as inline styles using
   light-theme ink (#b45309, #047857) on pale tints, which was close to
   invisible on a dark surface; they now go through the Badge tones. */
const VERIFICATION = {
  under_verification: { tone: "warning", label: "Under review" },
  verified: { tone: "success", label: "Verified" },
  rejected: { tone: "danger", label: "Rejected" },
  more_info_required: { tone: "warning", label: "More info needed" },
  suspended: { tone: "neutral", label: "Suspended" },
};

function StatCard({ label, value, to, action }) {
  return (
    <div className={styles.statCard}>
      <span className={styles.statLabel}>{label}</span>
      <span className={styles.statNumber}>{value ?? 0}</span>
      {action && (
        <Link to={to} className={styles.statLink}>
          {action}
        </Link>
      )}
    </div>
  );
}

function QuickActions({ actions }) {
  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <h2 className={styles.sectionTitle}>Quick actions</h2>
      </div>
      <div className={styles.actionGrid}>
        {actions.map((a) => (
          <Link key={a.to} to={a.to} className={styles.actionCard}>
            <span className={styles.actionTitle}>{a.title}</span>
            <span className={styles.actionBody}>{a.body}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function ApplicationsTable({ applications, page, onPageChange, perPage }) {
  const totalPages = Math.max(1, Math.ceil(applications.length / perPage));
  const rows = applications.slice((page - 1) * perPage, page * perPage);

  return (
    <>
      <div className={styles.tableCard}>
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Startup</th>
                <th>Position</th>
                <th>Status</th>
                <th>Submitted</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((app) => (
                <tr key={app.id}>
                  <td className={styles.cellStrong}>{app.startup?.title || "—"}</td>
                  <td>{app.position?.title || "General"}</td>
                  <td>
                    <Badge tone={STATUS_TONE[(app.status || "").toLowerCase()] || "warning"}>
                      {formatLabel(app.status || "pending")}
                    </Badge>
                  </td>
                  <td className={styles.cellNum}>{formatDate(app.created_at)}</td>
                  <td>
                    <Link
                      to={getStartupDetailPath(app.startup?.id)}
                      className={styles.rowLink}
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination
        page={page}
        totalPages={totalPages}
        onChange={onPageChange}
        scrollTargetId="applications"
      />
    </>
  );
}

const Dashboard = () => {
  useDarkSurface();

  const {
    user,
    isEntrepreneur,
    isStudent,
    isInvestor,
    loading: authLoading,
    isAuthenticated,
  } = useAuth();

  const [stats, setStats] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [myStartups, setMyStartups] = useState([]);
  const [positionsByStartup, setPositionsByStartup] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [appPage, setAppPage] = useState(1);
  const [positionPages, setPositionPages] = useState({});
  const [startupPage, setStartupPage] = useState(1);
  const timeoutRef = useRef(null);

  const loadDashboardData = useCallback(async () => {
    try {
      const response = await userAPI.getProfileData();
      setStats(response.data.stats);

      const sorted = (response.data.applications || [])
        .slice()
        .sort(
          (a, b) =>
            new Date(b.created_at || 0).getTime() -
            new Date(a.created_at || 0).getTime()
        );
      setApplications(sorted);

      const startups = response.data.startups || [];
      setMyStartups(startups);

      if (startups.length === 0) {
        setPositionsByStartup({});
        return;
      }

      const results = await Promise.all(
        startups.map(async (s) => {
          try {
            const res = await positionAPI.getStartupPositions(s.id);
            const positions =
              res.data?.positions || (Array.isArray(res.data) ? res.data : []);
            return [s.id, positions];
          } catch {
            return [s.id, []];
          }
        })
      );

      setPositionsByStartup(Object.fromEntries(results));
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return undefined;

    if (!isAuthenticated) {
      setLoading(false);
      return undefined;
    }

    if (user) {
      loadDashboardData();
      return undefined;
    }

    // Authenticated but the profile hasn't arrived; don't spin forever.
    timeoutRef.current = setTimeout(() => setLoading(false), 5000);
    return () => clearTimeout(timeoutRef.current);
  }, [authLoading, isAuthenticated, user, loadDashboardData]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/api/startups/${deleteTarget.id}`);
      setMyStartups((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      setPositionsByStartup((prev) => {
        const next = { ...prev };
        delete next[deleteTarget.id];
        return next;
      });
      setDeleteTarget(null);
      toast.success("Startup deleted.");
    } catch (error) {
      console.error("Error deleting startup:", error);
      toast.error("Couldn't delete that startup. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  const greeting = firstName(user);

  if (authLoading || loading) {
    return (
      <div className={styles.page}>
        <Navbar />
        <main className={styles.body}>
          <Container>
            <div className={styles.loading} role="status" aria-live="polite">
              <div className={styles.spinner} aria-hidden="true" />
              <p className={styles.loadingText}>Loading your dashboard</p>
            </div>
          </Container>
        </main>
        <Footer />
      </div>
    );
  }

  /* ── Entrepreneur ───────────────────────────────────────────────────── */

  const renderEntrepreneur = () => {
    const totalStartupPages = Math.max(
      1,
      Math.ceil(myStartups.length / STARTUPS_PER_PAGE)
    );
    const pagedStartups = myStartups.slice(
      (startupPage - 1) * STARTUPS_PER_PAGE,
      startupPage * STARTUPS_PER_PAGE
    );
    const collaborationStartups = myStartups.filter(
      (s) => s.type === "collaboration"
    );

    return (
      <>
        <div className={styles.statsGrid}>
          <StatCard
            label="My startups"
            value={stats?.startups_created}
            to="/createstartup"
            action="Create a startup"
          />
          <StatCard
            label="Applications received"
            value={stats?.applications_received}
            to="/startups-with-applications"
            action="Review applications"
          />
          <StatCard
            label="Profile views"
            value={stats?.profile_views}
            to="/account"
            action="View your profile"
          />
        </div>

        <QuickActions
          actions={[
            { to: "/favorites", title: "Saved startups", body: "Everything you've bookmarked." },
            { to: "/search", title: "Explore startups", body: "Find ventures to collaborate with." },
            { to: "/message", title: "Messages", body: "Talk to candidates and founders." },
          ]}
        />

        <section className={styles.section} id="startups">
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>My startups</h2>
            {myStartups.length > 0 && (
              <Button to="/createstartup" variant="secondary" size="sm">
                New startup
              </Button>
            )}
          </div>

          {myStartups.length === 0 ? (
            <div className={styles.empty}>
              <p className={styles.emptyText}>
                You haven&apos;t listed a startup yet. Listing one lets you post
                positions and receive applications.
              </p>
              <Button to="/createstartup">List your startup</Button>
            </div>
          ) : (
            <>
              <div className={styles.cardsGrid}>
                {pagedStartups.map((startup) => {
                  const verification =
                    VERIFICATION[startup.verification_status] ||
                    VERIFICATION.under_verification;

                  return (
                    <article key={startup.id} className={styles.startupCard}>
                      {/* The card body is the link, so clicking anywhere on
                          it opens the startup. The action row sits outside
                          the link so its buttons keep working. */}
                      <Link
                        to={getStartupDetailPath(startup.id)}
                        className={styles.cardBody}
                      >
                      <div className={styles.startupHead}>
                        <h3 className={styles.startupTitle}>{startup.title}</h3>
                      </div>

                      <div className={styles.startupBadges}>
                        <Badge tone="neutral">
                          {formatLabel(startup.category || "other")}
                        </Badge>
                        <Badge tone={verification.tone}>{verification.label}</Badge>
                      </div>

                      {startup.description && (
                        <p className={styles.startupDesc}>{startup.description}</p>
                      )}

                      <div className={styles.startupStats}>
                        {startup.type === "marketplace" ? (
                          <>
                            <div>
                              <span className={styles.miniLabel}>Revenue</span>
                              <span className={styles.miniValue}>
                                {startup.revenue || "—"}
                              </span>
                            </div>
                            <div>
                              <span className={styles.miniLabel}>Profit</span>
                              <span className={styles.miniValue}>
                                {startup.profit || "—"}
                              </span>
                            </div>
                            <div>
                              <span className={styles.miniLabel}>Asking price</span>
                              <span className={styles.miniValue}>
                                {startup.asking_price || "—"}
                              </span>
                            </div>
                          </>
                        ) : (
                          <>
                            <div>
                              <span className={styles.miniLabel}>Industry</span>
                              <span className={styles.miniValue}>
                                {startup.field || "—"}
                              </span>
                            </div>
                            <div>
                              <span className={styles.miniLabel}>Model</span>
                              <span className={styles.miniValue}>
                                {startup.category ? formatLabel(startup.category) : "—"}
                              </span>
                            </div>
                            <div>
                              <span className={styles.miniLabel}>Team size</span>
                              <span className={styles.miniValue}>
                                {startup.team_size || "—"}
                              </span>
                            </div>
                          </>
                        )}
                      </div>

                      </Link>

                      <div className={styles.startupActions}>
                        <Button
                          to={getStartupDetailPath(startup.id)}
                          variant="secondary"
                          size="sm"
                        >
                          View details
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setDeleteTarget({ id: startup.id, title: startup.title })
                          }
                        >
                          Delete
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>

              <Pagination
                page={startupPage}
                totalPages={totalStartupPages}
                onChange={setStartupPage}
                scrollTargetId="startups"
              />
            </>
          )}
        </section>

        <section className={styles.section} id="positions">
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>My positions</h2>
          </div>

          {collaborationStartups.length === 0 ? (
            <div className={styles.empty}>
              <p className={styles.emptyText}>
                Positions belong to collaboration startups. Create one to start
                hiring.
              </p>
            </div>
          ) : (
            collaborationStartups.map((startup) => {
              const positions = positionsByStartup[startup.id] || [];
              const page = positionPages[startup.id] || 1;
              const totalPages = Math.max(
                1,
                Math.ceil(positions.length / POSITIONS_PER_PAGE)
              );
              const rows = positions.slice(
                (page - 1) * POSITIONS_PER_PAGE,
                page * POSITIONS_PER_PAGE
              );

              return (
                <div key={startup.id} className={styles.group}>
                  <div className={styles.groupHead}>
                    <h3 className={styles.groupTitle}>{startup.title}</h3>
                    <Link
                      to={`/startups/${startup.id}/positions`}
                      className={styles.rowLink}
                    >
                      Manage positions
                    </Link>
                  </div>

                  {positions.length === 0 ? (
                    <p className={styles.groupEmpty}>No positions posted yet.</p>
                  ) : (
                    <>
                      <div className={styles.tableScroll}>
                        <table className={styles.table}>
                          <thead>
                            <tr>
                              <th>Title</th>
                              <th>Status</th>
                              <th>Applications</th>
                              <th>Posted</th>
                              <th />
                            </tr>
                          </thead>
                          <tbody>
                            {rows.map((p) => (
                              <tr key={p.id}>
                                <td className={styles.cellStrong}>{p.title}</td>
                                <td>
                                  <Badge
                                    tone={p.is_active ? "success" : "neutral"}
                                    dot
                                  >
                                    {p.is_active ? "Active" : "Closed"}
                                  </Badge>
                                </td>
                                <td className={styles.cellNum}>
                                  {p.applications_count || 0}
                                </td>
                                <td className={styles.cellNum}>
                                  {formatDate(p.created_at)}
                                </td>
                                <td>
                                  <Link
                                    to={`/positions/${p.id}/applications`}
                                    className={styles.rowLink}
                                  >
                                    View applications
                                  </Link>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {totalPages > 1 && (
                        <div className={styles.groupPager}>
                          <Pagination
                            page={page}
                            totalPages={totalPages}
                            onChange={(next) =>
                              setPositionPages((prev) => ({
                                ...prev,
                                [startup.id]: next,
                              }))
                            }
                            scrollTargetId="positions"
                          />
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })
          )}
        </section>
      </>
    );
  };

  /* ── Student ────────────────────────────────────────────────────────── */

  const renderStudent = () => (
    <>
      <div className={styles.statsGrid}>
        <StatCard
          label="Applications sent"
          value={stats?.applications_sent ?? applications.length}
          to="/collaboration"
          action="Find more roles"
        />
        <StatCard
          label="Saved startups"
          value={stats?.favorites_count}
          to="/favorites"
          action="View saved"
        />
        <StatCard
          label="Profile views"
          value={stats?.profile_views}
          to="/account"
          action="View your profile"
        />
      </div>

      <QuickActions
        actions={[
          { to: "/search", title: "Explore startups", body: "Find ventures that match your skills." },
          { to: "/collaboration", title: "Open roles", body: "Startups looking for people right now." },
          { to: "/message", title: "Messages", body: "Talk to founders." },
        ]}
      />

      <section className={styles.section} id="applications">
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Your applications</h2>
        </div>

        {applications.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyText}>
              You haven&apos;t applied anywhere yet. Every listing states what
              you earn and how much time it asks for.
            </p>
            <Button to="/collaboration">Browse open roles</Button>
          </div>
        ) : (
          <ApplicationsTable
            applications={applications}
            page={appPage}
            onPageChange={setAppPage}
            perPage={APPLICATIONS_PER_PAGE}
          />
        )}
      </section>
    </>
  );

  /* ── Investor ───────────────────────────────────────────────────────── */

  const renderInvestor = () => (
    <>
      <div className={styles.statsGrid}>
        <StatCard
          label="Saved startups"
          value={stats?.favorites_count}
          to="/favorites"
          action="View saved"
        />
        <StatCard
          label="Interests registered"
          value={stats?.interests_count}
          to="/investor-dashboard"
          action="View interests"
        />
      </div>

      <QuickActions
        actions={[
          { to: "/marketplace", title: "Marketplace", body: "Startups raising or up for sale." },
          { to: "/search", title: "Explore startups", body: "Browse every listing." },
          { to: "/message", title: "Messages", body: "Talk to founders." },
        ]}
      />
    </>
  );

  return (
    <div className={styles.page}>
      <Navbar />

      <main className={styles.body}>
        <Container>
          <div className={styles.welcome}>
            <h1 className={styles.title}>
              {greeting ? `Welcome back, ${greeting}` : "Your dashboard"}
            </h1>
            <p className={styles.lede}>
              {isEntrepreneur()
                ? "Your startups, positions and the people applying to them."
                : isInvestor()
                ? "What you're tracking across the platform."
                : "Where your applications stand."}
            </p>
          </div>

          {!user ? (
            <div className={styles.empty}>
              <p className={styles.emptyText}>
                We couldn&apos;t load your profile. Refresh the page, or sign in
                again if this keeps happening.
              </p>
            </div>
          ) : (
            <>
              {isEntrepreneur() && renderEntrepreneur()}
              {isStudent() && renderStudent()}
              {isInvestor() && renderInvestor()}
            </>
          )}
        </Container>
      </main>

      <Footer />

      {deleteTarget && (
        <div
          className={styles.overlay}
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            className={styles.dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="sl-delete-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className={styles.dialogTitle} id="sl-delete-title">
              Delete {deleteTarget.title}?
            </h2>
            <p className={styles.dialogBody}>
              This removes the startup along with its positions and the
              applications people have sent to it.
            </p>
            <p className={styles.dialogWarn}>This cannot be undone.</p>

            <div className={styles.dialogActions}>
              <Button
                variant="secondary"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Keep it
              </Button>
              <Button variant="danger" onClick={confirmDelete} loading={deleting}>
                Delete startup
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
export { Dashboard };
