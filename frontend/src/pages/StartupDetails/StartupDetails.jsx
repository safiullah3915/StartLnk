import React, { useState, useEffect, useCallback } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import SEOHead from "../../components/SEOHead/SEOHead";
import { Navbar } from "../../components/Navbar/Navbar";
import { Footer } from "../../components/Footer/Footer";
import { Avatar, Badge, Button, Container, Input } from "../../components/ui";
import useDarkSurface from "../../hooks/useDarkSurface";
import cn from "../../utils/cn";
import formatLabel from "../../utils/formatLabel";
import { displayName } from "../../utils/displayName";
import { useAuth } from "../../contexts/AuthContext";
import { startupAPI, userAPI, recommendationAPI } from "../../utils/apiServices";
import apiClient from "../../utils/axiosConfig";
import styles from "./StartupDetails.module.css";

const TEAM_PER_PAGE = 4;
const SITE_URL = "https://startlnk.xyz";

/* Recharts needs real colour values, so these mirror the design tokens:
   electric-500, signal-400, text-muted, border and surface-overlay. */
const CHART = {
  revenue: "#5e61ff",
  profit: "#22d3ee",
  asking: "#f87171",
  axis: "#9aa0b4",
  grid: "rgba(255, 255, 255, 0.08)",
  tooltipBg: "#1b1836",
  tooltipBorder: "rgba(255, 255, 255, 0.14)",
  tooltipText: "#e7e9f3",
};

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

const HeartIcon = (filled) => (
  <svg viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} aria-hidden="true">
    <path
      d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1L12 21l7.7-7.6 1.1-1a5.5 5.5 0 0 0 0-7.8z"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  </svg>
);

const ThumbUp = (filled) => (
  <svg viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} aria-hidden="true">
    <path
      d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const ThumbDown = (filled) => (
  <svg viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} aria-hidden="true">
    <path
      d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const TickIcon = (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" width="16" height="16">
    <path
      d="M20 6 9 17l-5-5"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const parseCurrency = (value) => {
  if (!value) return 0;
  const parsed = parseFloat(String(value).replace(/[$,\s]/g, "").trim());
  return Number.isNaN(parsed) ? 0 : parsed;
};

const money = (n) => `$${Number(n).toLocaleString()}`;

/* ─── Charts ───────────────────────────────────────────────────────────── */

function FinancialCharts({ startup }) {
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth <= 768 : false
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const perf = startup.performance || {};
  const revenueData = [
    { label: "TTM", revenue: parseCurrency(perf.ttmRevenue || startup.ttm_revenue) },
    {
      label: "Last month",
      revenue: parseCurrency(perf.lastMonthRevenue || startup.last_month_revenue),
    },
    { label: "Current", revenue: parseCurrency(startup.revenue) },
  ];
  const profitData = [
    { label: "TTM", profit: parseCurrency(perf.ttmProfit || startup.ttm_profit) },
    {
      label: "Last month",
      profit: parseCurrency(perf.lastMonthProfit || startup.last_month_profit),
    },
    { label: "Current", profit: parseCurrency(startup.profit) },
  ];

  const askingPrice = parseCurrency(startup.asking_price);
  const maxRevenue = Math.max(...revenueData.map((d) => d.revenue));
  const maxProfit = Math.max(...profitData.map((d) => d.profit));

  // Nothing to draw if every figure is zero.
  if (maxRevenue === 0 && maxProfit === 0 && askingPrice === 0) return null;

  const height = isMobile ? 280 : 360;
  const axisTick = { fontSize: isMobile ? 11 : 12, fill: CHART.axis };
  const tooltipStyle = {
    backgroundColor: CHART.tooltipBg,
    border: `1px solid ${CHART.tooltipBorder}`,
    borderRadius: 12,
    color: CHART.tooltipText,
    fontSize: 13,
  };

  return (
    <div className={styles.charts}>
      <div className={styles.chart}>
        <h3 className={styles.chartTitle}>Revenue</h3>
        <ResponsiveContainer width="100%" height={height}>
          <BarChart
            data={revenueData}
            margin={{ top: 8, right: 8, left: isMobile ? -16 : 0, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={CHART.grid} vertical={false} />
            <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} />
            <YAxis
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              width={isMobile ? 48 : 72}
              tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)}
              domain={[0, maxRevenue > 0 ? Math.ceil(maxRevenue * 1.2) : 10000]}
            />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.04)" }}
              contentStyle={tooltipStyle}
              formatter={(v) => [money(v), "Revenue"]}
            />
            <Bar dataKey="revenue" fill={CHART.revenue} radius={[6, 6, 0, 0]} maxBarSize={64} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className={styles.chart}>
        <h3 className={styles.chartTitle}>
          Profit{askingPrice > 0 ? " against asking price" : ""}
        </h3>
        <ResponsiveContainer width="100%" height={height}>
          <LineChart
            data={profitData}
            margin={{ top: 8, right: 8, left: isMobile ? -16 : 0, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={CHART.grid} vertical={false} />
            <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} />
            <YAxis
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              width={isMobile ? 48 : 72}
              tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)}
              domain={[
                0,
                Math.max(maxProfit, askingPrice) > 0
                  ? Math.ceil(Math.max(maxProfit, askingPrice) * 1.2)
                  : 10000,
              ]}
            />
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={(v) => [money(v), "Profit"]}
            />
            {askingPrice > 0 && (
              <ReferenceLine
                y={askingPrice}
                stroke={CHART.asking}
                strokeDasharray="5 5"
                label={{
                  value: `Asking ${money(askingPrice)}`,
                  position: "insideTopRight",
                  fill: CHART.asking,
                  fontSize: 12,
                }}
              />
            )}
            <Legend wrapperStyle={{ fontSize: 12, color: CHART.axis }} />
            <Line
              type="monotone"
              dataKey="profit"
              stroke={CHART.profit}
              strokeWidth={2}
              dot={{ r: 4, fill: CHART.profit }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ─── Page ─────────────────────────────────────────────────────────────── */

const StartupDetails = () => {
  useDarkSurface();

  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isStudent, isInvestor, isEntrepreneur } = useAuth();

  const [startup, setStartup] = useState(null);
  const [positions, setPositions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFavorited, setIsFavorited] = useState(false);
  const [hasInterest, setHasInterest] = useState(false);
  const [interestMessage, setInterestMessage] = useState("");
  const [sendingInterest, setSendingInterest] = useState(false);
  const [hasLike, setHasLike] = useState(false);
  const [hasDislike, setHasDislike] = useState(false);
  const [appliedPositionIds, setAppliedPositionIds] = useState(new Set());
  const [appliedStartupIds, setAppliedStartupIds] = useState(new Set());
  const [teamPage, setTeamPage] = useState(1);

  const loadStartupDetails = useCallback(async () => {
    try {
      const response = await apiClient.get(`/api/startups/${id}`);
      setStartup(response.data);
    } catch (error) {
      const status = error.response?.status;
      console.error("Failed to load startup details:", error);

      if (status === 404) {
        toast.error("That startup doesn't exist.");
        if (window.history.length > 2) navigate(-1);
        else navigate("/marketplace");
      } else if (status === 500) {
        toast.error("Couldn't load this startup — its data may be incomplete.");
      } else {
        toast.error("Couldn't load this startup. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  const loadPositions = useCallback(async () => {
    try {
      const response = await startupAPI.getStartupPositions(id);
      const list = response.data?.positions || (Array.isArray(response.data) ? response.data : []);
      setPositions(list.filter((p) => p.is_active));
    } catch (error) {
      console.error("Failed to load positions:", error);
      setPositions([]);
    }
  }, [id]);

  /* Keyed on the user's id and role rather than on the isInvestor/isStudent
     helpers, which AuthContext rebuilds on every render. */
  const userId = user?.id;
  const role = user?.role;

  useEffect(() => {
    loadStartupDetails();
    loadPositions();
  }, [loadStartupDetails, loadPositions]);

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;

    (async () => {
      try {
        const response = await userAPI.getUserFavorites();
        const favorites = response.data.results || response.data;
        if (!cancelled && Array.isArray(favorites)) {
          setIsFavorited(favorites.some((f) => f.startup?.id === id));
        }
      } catch (error) {
        console.error("Failed to check favorite status:", error);
      }

      try {
        const response = await recommendationAPI.getStartupInteractionStatus(id);
        if (!cancelled) {
          setHasLike(response.data.has_like || false);
          setHasDislike(response.data.has_dislike || false);
        }
      } catch (error) {
        console.error("Failed to check interaction status:", error);
      }

      if (role === "investor") {
        try {
          const response = await userAPI.getUserInterests();
          const interests = response.data.results || response.data;
          if (!cancelled && Array.isArray(interests)) {
            setHasInterest(interests.some((i) => i.startup?.id === id));
          }
        } catch (error) {
          console.error("Failed to check interest status:", error);
        }
      } else {
        try {
          const response = await userAPI.getUserApplications();
          const applications = response.data.results || response.data;
          if (!cancelled && Array.isArray(applications)) {
            setAppliedPositionIds(
              new Set(applications.filter((a) => a.position?.id).map((a) => a.position.id))
            );
            setAppliedStartupIds(
              new Set(applications.filter((a) => a.startup?.id).map((a) => a.startup.id))
            );
          }
        } catch (error) {
          console.error("Failed to check applied positions:", error);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id, userId, role]);

  const requireLogin = (what) => {
    toast.error(`Please log in to ${what}.`);
    navigate("/login");
  };

  const handleLike = async () => {
    if (!user) return requireLogin("like startups");
    try {
      if (hasLike) {
        await recommendationAPI.unlikeStartup(id);
        setHasLike(false);
      } else {
        await recommendationAPI.likeStartup(id);
        setHasLike(true);
        setHasDislike(false);
      }
    } catch (error) {
      console.error("Failed to like startup:", error);
      toast.error("Couldn't register that. Please try again.");
    }
  };

  const handleDislike = async () => {
    if (!user) return requireLogin("rate startups");
    try {
      if (hasDislike) {
        await recommendationAPI.undislikeStartup(id);
        setHasDislike(false);
      } else {
        await recommendationAPI.dislikeStartup(id);
        setHasDislike(true);
        setHasLike(false);
      }
    } catch (error) {
      console.error("Failed to dislike startup:", error);
      toast.error("Couldn't register that. Please try again.");
    }
  };

  const toggleFavorite = async () => {
    if (!user) return requireLogin("save startups");
    try {
      if (isFavorited) {
        await startupAPI.deleteFavorite(id);
        setIsFavorited(false);
        toast.success("Removed from saved.");
      } else {
        await startupAPI.toggleFavorite(id);
        setIsFavorited(true);
        toast.success("Saved.");
      }
    } catch (error) {
      console.error("Failed to toggle favorite:", error);
      if (error.response?.status === 403 || error.response?.status === 401) {
        requireLogin("save startups");
      } else {
        toast.error("Couldn't update your saved startups.");
      }
    }
  };

  const expressInterest = async () => {
    if (!user || !isInvestor()) return requireLogin("express interest as an investor");
    if (!interestMessage.trim()) {
      toast.error("Add a short message first.");
      return;
    }

    setSendingInterest(true);
    try {
      await startupAPI.expressInterest(id, { message: interestMessage });
      setHasInterest(true);
      setInterestMessage("");
      toast.success("Interest sent to the founder.");
    } catch (error) {
      console.error("Failed to express interest:", error);
      if (error.response?.status === 403 || error.response?.status === 401) {
        requireLogin("express interest");
      } else {
        toast.error("Couldn't send your interest. Please try again.");
      }
    } finally {
      setSendingInterest(false);
    }
  };

  /* ── States ── */

  if (loading) {
    return (
      <div className={styles.page}>
        <Navbar />
        <main className={styles.body}>
          <Container>
            <div className={styles.centre} role="status" aria-live="polite">
              <div className={styles.spinner} aria-hidden="true" />
              <p className={styles.centreText}>Loading</p>
            </div>
          </Container>
        </main>
        <Footer />
      </div>
    );
  }

  if (!startup) {
    return (
      <div className={styles.page}>
        <Navbar />
        <main className={styles.body}>
          <Container>
            <div className={styles.centre}>
              <p className={styles.centreText}>We couldn&apos;t find that startup.</p>
              <Button to="/search">Browse startups</Button>
            </div>
          </Container>
        </main>
        <Footer />
      </div>
    );
  }

  /* ── Derived ── */

  const isOwner = user?.id === startup.owner?.id;
  const isCollaboration = startup.type === "collaboration";
  const founder = displayName(startup.owner) || "Founder";
  const appliedToStartup = appliedStartupIds.has(startup.id);

  const teamMembers = [
    { id: `founder-${startup.owner?.id}`, user: startup.owner, role: "Founder" },
    ...(startup.team_members || []).filter((m) => m.user?.id !== startup.owner?.id),
  ];
  const teamPages = Math.max(1, Math.ceil(teamMembers.length / TEAM_PER_PAGE));
  const shownTeam = teamMembers.slice(
    (teamPage - 1) * TEAM_PER_PAGE,
    teamPage * TEAM_PER_PAGE
  );

  const facts = isCollaboration
    ? [
        ["Industry", startup.field],
        ["Stage", startup.phase],
        ["Team size", startup.team_size],
        ["Model", startup.category ? formatLabel(startup.category) : null],
      ]
    : [
        ["Asking price", startup.asking_price],
        ["Revenue", startup.revenue],
        ["Profit", startup.profit],
        ["Industry", startup.field],
      ];

  const startupUrl = `${SITE_URL}/startupdetail/${startup.id}`;
  const typeLabel = isCollaboration ? "Startup Collaboration" : "Startup Marketplace";
  const descExcerpt = startup.description
    ? startup.description.slice(0, 155) + (startup.description.length > 155 ? "…" : "")
    : "";

  const startupSchema = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: startup.title,
      description: startup.description,
      url: startupUrl,
      founder: { "@type": "Person", name: founder },
    },
    ...positions.slice(0, 5).map((p) => ({
      "@context": "https://schema.org",
      "@type": "JobPosting",
      title: p.title,
      description: p.description || `Join ${startup.title} as ${p.title}`,
      datePosted: (p.created_at || "").slice(0, 10),
      employmentType: "OTHER",
      hiringOrganization: {
        "@type": "Organization",
        name: startup.title,
        sameAs: startupUrl,
      },
      jobLocation: {
        "@type": "Place",
        address: { "@type": "PostalAddress", addressCountry: "PK" },
      },
      directApply: true,
      url: startupUrl,
    })),
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        {
          "@type": "ListItem",
          position: 2,
          name: typeLabel,
          item: `${SITE_URL}/${startup.type}`,
        },
        { "@type": "ListItem", position: 3, name: startup.title, item: startupUrl },
      ],
    },
  ];

  /* The primary action depends on who's looking. */
  const renderCta = () => {
    if (isOwner) {
      return (
        <div className={styles.cta}>
          {isCollaboration && (
            <Button to={`/startups/${id}/positions`} fullWidth>
              Manage positions
            </Button>
          )}
          <Button to="/startups-with-applications" variant="secondary" fullWidth>
            View applications
          </Button>
        </div>
      );
    }

    if (isInvestor()) {
      return (
        <div className={styles.cta}>
          <Button
            variant={hasInterest ? "secondary" : "primary"}
            fullWidth
            disabled={hasInterest}
            onClick={() =>
              document
                .getElementById("interest")
                ?.scrollIntoView({ behavior: "smooth", block: "center" })
            }
          >
            {hasInterest ? "Interest sent" : "Express interest"}
          </Button>
          <p className={styles.ctaNote}>
            {hasInterest
              ? "The founder can see your interest."
              : "Takes you to the message form."}
          </p>
        </div>
      );
    }

    if (!isCollaboration) return null;

    if (appliedToStartup) {
      return (
        <div className={styles.cta}>
          <Button variant="secondary" fullWidth disabled>
            Already applied
          </Button>
          <p className={styles.ctaNote}>One application per startup.</p>
        </div>
      );
    }

    if (positions.length === 0) {
      return (
        <div className={styles.cta}>
          <Button variant="secondary" fullWidth disabled>
            No open roles
          </Button>
          <p className={styles.ctaNote}>Check back — roles are posted here.</p>
        </div>
      );
    }

    return (
      <div className={styles.cta}>
        <Button to={`/apply-for-collaboration/${id}`} fullWidth>
          Apply to join
        </Button>
        <p className={styles.ctaNote}>
          {positions.length === 1 ? "1 open role" : `${positions.length} open roles`}
        </p>
      </div>
    );
  };

  return (
    <div className={styles.page}>
      <SEOHead
        title={`${startup.title} — ${typeLabel}`}
        description={`${descExcerpt} Founded by ${founder}. Explore this ${startup.category} startup on StartLnk.`}
        canonical={startupUrl}
        og={{
          title: `${startup.title} | StartLnk Startup`,
          description: descExcerpt,
          url: startupUrl,
          type: "website",
        }}
        twitter={{
          title: `${startup.title} | StartLnk`,
          description: descExcerpt,
        }}
        schema={startupSchema}
      />
      <Navbar />

      <main className={styles.body}>
        <Container>
          <Link to={isCollaboration ? "/collaboration" : "/marketplace"} className={styles.back}>
            {BackIcon}
            {isCollaboration ? "Open roles" : "Marketplace"}
          </Link>

          <div className={styles.masthead}>
            <div className={styles.titleBlock}>
              <h1 className={styles.title}>{startup.title}</h1>

              <div className={styles.tags}>
                {startup.category && (
                  <Badge tone="neutral">{formatLabel(startup.category)}</Badge>
                )}
                {startup.type &&
                  formatLabel(startup.type) !== formatLabel(startup.category || "") && (
                    <Badge tone="neutral">{formatLabel(startup.type)}</Badge>
                  )}
                {startup.field && <Badge tone="neutral">{startup.field}</Badge>}
              </div>

              <div className={styles.founder}>
                <Avatar
                  src={startup.owner?.profile_picture}
                  name={founder}
                  size="md"
                  ring
                />
                <span className={styles.founderText}>
                  <span className={styles.founderName}>{founder}</span>
                  <span className={styles.founderMeta}>
                    Founder{startup.owner?.username ? ` · @${startup.owner.username}` : ""}
                  </span>
                </span>
              </div>
            </div>

            {user && (
              <div className={styles.reactions}>
                <button
                  type="button"
                  className={cn(styles.icon, isFavorited && styles.iconSaved)}
                  onClick={toggleFavorite}
                  aria-pressed={isFavorited}
                  title={isFavorited ? "Remove from saved" : "Save this startup"}
                >
                  {HeartIcon(isFavorited)}
                </button>
                <button
                  type="button"
                  className={cn(styles.icon, hasLike && styles.iconOn)}
                  onClick={handleLike}
                  aria-pressed={hasLike}
                  title={hasLike ? "Remove like" : "Like — shows me more like this"}
                >
                  {ThumbUp(hasLike)}
                </button>
                <button
                  type="button"
                  className={cn(styles.icon, hasDislike && styles.iconOn)}
                  onClick={handleDislike}
                  aria-pressed={hasDislike}
                  title={hasDislike ? "Remove dislike" : "Not for me — show fewer like this"}
                >
                  {ThumbDown(hasDislike)}
                </button>
              </div>
            )}
          </div>

          <div className={styles.layout}>
            <div className={styles.main}>
              {startup.description && (
                <section className={styles.section}>
                  <h2 className={styles.sectionTitle}>About</h2>
                  <p className={styles.prose}>{startup.description}</p>
                </section>
              )}

              {!isCollaboration && (
                <section className={styles.section}>
                  <h2 className={styles.sectionTitle}>Financials</h2>
                  <div className={styles.metrics}>
                    {[
                      ["TTM revenue", startup.performance?.ttmRevenue || startup.ttm_revenue],
                      ["TTM profit", startup.performance?.ttmProfit || startup.ttm_profit],
                      [
                        "Last month revenue",
                        startup.performance?.lastMonthRevenue || startup.last_month_revenue,
                      ],
                      [
                        "Last month profit",
                        startup.performance?.lastMonthProfit || startup.last_month_profit,
                      ],
                    ].map(([label, value]) => (
                      <div key={label} className={styles.metric}>
                        <span className={styles.metricLabel}>{label}</span>
                        <span className={styles.metricValue}>{value || "—"}</span>
                      </div>
                    ))}
                  </div>
                  <FinancialCharts startup={startup} />
                </section>
              )}

              <section className={styles.section}>
                <h2 className={styles.sectionTitle}>Team</h2>
                <div className={styles.team}>
                  {shownTeam.map((member) => (
                    <div key={member.id} className={styles.member}>
                      <Avatar
                        src={member.user?.profile_picture}
                        name={displayName(member.user) || "Member"}
                        size="md"
                      />
                      <span className={styles.memberText}>
                        <span className={styles.memberName}>
                          {displayName(member.user) || "Member"}
                        </span>
                        <span className={styles.memberRole}>{member.role}</span>
                      </span>
                    </div>
                  ))}
                </div>

                {teamPages > 1 && (
                  <div className={styles.dots}>
                    {Array.from({ length: teamPages }).map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        className={cn(styles.dot, teamPage === i + 1 && styles.dotOn)}
                        onClick={() => setTeamPage(i + 1)}
                        aria-label={`Team page ${i + 1}`}
                        aria-current={teamPage === i + 1}
                      />
                    ))}
                  </div>
                )}
              </section>

              {!isInvestor() && isCollaboration && (
                <section className={styles.section}>
                  <h2 className={styles.sectionTitle}>Open roles</h2>

                  {positions.length === 0 ? (
                    <p className={styles.prose}>
                      No roles are open right now. They appear here as the founder
                      posts them.
                    </p>
                  ) : (
                    <div className={styles.positions}>
                      {positions.map((position) => {
                        const canApply =
                          isStudent() || (isEntrepreneur() && !isOwner);
                        const alreadyThis = appliedPositionIds.has(position.id);

                        return (
                          <article key={position.id} className={styles.position}>
                            <div className={styles.positionHead}>
                              <h3 className={styles.positionTitle}>{position.title}</h3>
                              <div className={styles.positionTerms}>
                                {position.earn_through && (
                                  <Badge tone="neutral">{position.earn_through}</Badge>
                                )}
                                {position.time_commitment && (
                                  <Badge tone="neutral">{position.time_commitment}</Badge>
                                )}
                              </div>
                            </div>

                            {position.description && (
                              <p className={styles.positionBody}>{position.description}</p>
                            )}

                            {position.requirements && (
                              <div className={styles.positionReq}>
                                <span className={styles.reqLabel}>Requirements</span>
                                <p className={styles.positionBody}>
                                  {position.requirements}
                                </p>
                              </div>
                            )}

                            {canApply && (
                              <div className={styles.positionFoot}>
                                {alreadyThis ? (
                                  <span className={styles.applied}>
                                    {TickIcon} Applied
                                  </span>
                                ) : appliedToStartup ? (
                                  <span className={cn(styles.applied, styles.appliedMuted)}>
                                    You&apos;ve already applied to this startup
                                  </span>
                                ) : (
                                  <Button
                                    to={`/apply-for-collaboration/${id}?position=${position.id}`}
                                    size="sm"
                                  >
                                    Apply for this role
                                  </Button>
                                )}
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {isInvestor() && (
                <section className={styles.section} id="interest">
                  <h2 className={styles.sectionTitle}>Express interest</h2>
                  {hasInterest ? (
                    <p className={styles.interestDone}>
                      {TickIcon} The founder has your interest.
                    </p>
                  ) : (
                    <div className={styles.interest}>
                      <Input
                        multiline
                        rows={4}
                        value={interestMessage}
                        onChange={(e) => setInterestMessage(e.target.value)}
                        placeholder="What interests you about this startup, and what you could bring beyond capital."
                        aria-label="Message to the founder"
                      />
                      <div>
                        <Button onClick={expressInterest} loading={sendingInterest}>
                          Send to founder
                        </Button>
                      </div>
                    </div>
                  )}
                </section>
              )}
            </div>

            <aside className={styles.rail}>
              <div className={styles.card}>
                <h2 className={styles.cardTitle}>At a glance</h2>
                <div className={styles.facts}>
                  {facts.map(([key, value]) => (
                    <div key={key} className={styles.fact}>
                      <span className={styles.factKey}>{key}</span>
                      <span className={styles.factValue}>{value || "—"}</span>
                    </div>
                  ))}
                </div>
              </div>

              {renderCta() && <div className={styles.card}>{renderCta()}</div>}
            </aside>
          </div>
        </Container>
      </main>

      <Footer />
    </div>
  );
};

export default StartupDetails;
