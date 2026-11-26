import React, { useState, useEffect, useMemo, useCallback } from "react";
import SEOHead from "../../components/SEOHead/SEOHead";
import { Navbar } from "../../components/Navbar/Navbar";
import { Footer } from "../../components/Footer/Footer";
import BrowseToolbar from "../../components/BrowseToolbar/BrowseToolbar";
import StartupCard from "../../components/StartupCard/StartupCard";
import ResultsState, { CardSkeletonGrid } from "../../components/ResultsState/ResultsState";
import Pagination from "../../components/Pagination/Pagination";
import { Button, Container } from "../../components/ui";
import useDarkSurface from "../../hooks/useDarkSurface";
import formatLabel from "../../utils/formatLabel";
import styles from "./Collaboration.module.css";
import { positionAPI, userAPI } from "../../utils/apiServices";
import { useAuth } from "../../contexts/AuthContext";
import { getStartupDetailPath, normalizeId } from "../../utils/idUtils";

const POSITIONS_PER_PAGE = 9;

/* Values match what the backend stores and must not be relabelled. */
const FILTER_GROUPS = [
  {
    key: "category",
    title: "Business model",
    options: [
      { value: "saas", label: "SaaS" },
      { value: "marketplace", label: "Marketplace" },
      { value: "ecommerce", label: "E-commerce" },
      { value: "agency", label: "Agency" },
      { value: "subscription", label: "Subscription" },
      { value: "social_platform", label: "Social platform" },
    ],
  },
  {
    key: "field",
    title: "Industry",
    options: [
      "Fintech", "HealthTech", "EdTech", "LegalTech", "Real Estate",
      "AI / ML", "Web3 / Crypto", "Media", "Gaming",
      "Robotics / Hardware", "Logistics", "Other",
    ].map((v) => ({ value: v, label: v })),
  },
  {
    key: "phase",
    title: "Startup stage",
    options: [
      { value: "Idea Stage", label: "Idea stage" },
      { value: "Pre-MVP", label: "Pre-MVP" },
      { value: "MVP Built", label: "MVP built" },
      { value: "Early Traction", label: "Early traction" },
      { value: "Product-Market Fit", label: "Product-market fit" },
      { value: "Growth Stage", label: "Growth" },
      { value: "Fundraising Stage", label: "Fundraising" },
    ],
  },
  {
    key: "team_size",
    title: "Team size",
    options: [
      { value: "1", label: "Just me" },
      { value: "2-5", label: "2–5 people" },
      { value: "6-10", label: "6–10 people" },
      { value: "11-25", label: "11–25 people" },
      { value: "25+", label: "25+ people" },
    ],
  },
];

const EMPTY_FILTERS = { category: "", field: "", phase: "", team_size: "", query: "" };

/* ─── Normalisation ──────────────────────────────────────────────────────
   Stored values drift ("MVP" vs "MVP Stage", "2-5" vs "2 to 5 people"), so
   both sides are flattened before comparison. Carried over unchanged. */

const normalizeText = (value) =>
  String(value || "").trim().toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");

const PHASE_ALIASES = {
  "idea stage": "idea stage",
  "building mvp": "building mvp",
  mvp: "mvp",
  "mvp stage": "mvp",
  "product market fit": "product market fit",
  "fund raising": "fund raising",
  fundraising: "fund raising",
  growth: "growth",
};

const TEAM_SIZE_ALIASES = {
  1: "1", "just me": "1",
  "2 5": "2-5", "2 to 5": "2-5", "2 5 people": "2-5", "2-5": "2-5",
  "6 10": "6-10", "6 to 10": "6-10", "6 10 people": "6-10", "6-10": "6-10",
  "11 25": "11-25", "11 to 25": "11-25", "11 25 people": "11-25", "11-25": "11-25",
  "25+": "25+", "25 plus": "25+", "25 people": "25+", "25+ people": "25+",
};

const canon = (map, value) => map[normalizeText(value)] || normalizeText(value);

const Collaboration = () => {
  useDarkSurface();

  const [allPositions, setAllPositions] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS });
  const [appliedPositionIds, setAppliedPositionIds] = useState(new Set());
  const [appliedStartupIds, setAppliedStartupIds] = useState(new Set());

  const { isStudent, isInvestor, isEntrepreneur, user } = useAuth();

  // Debounced so typing doesn't re-filter the whole list per keystroke.
  useEffect(() => {
    const handle = setTimeout(() => {
      setFilters((prev) =>
        prev.query === searchInput ? prev : { ...prev, query: searchInput }
      );
    }, 300);
    return () => clearTimeout(handle);
  }, [searchInput]);

  const loadPositions = useCallback(async () => {
    try {
      setLoading(true);
      setFailed(false);
      const response = await positionAPI.getAllPositions({});
      const list =
        response.data?.results || (Array.isArray(response.data) ? response.data : []);
      setAllPositions(list);
    } catch (error) {
      console.error("Failed to load positions:", error);
      setFailed(true);
      setAllPositions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPositions();
  }, [loadPositions, user, isEntrepreneur]);

  /* Which positions the viewer has already applied to. Non-critical: a
     failure here just means no "applied" badges. */
  useEffect(() => {
    if (!user || isInvestor()) return;

    let cancelled = false;
    userAPI
      .getUserApplications()
      .then((response) => {
        if (cancelled) return;
        const applications = response.data.results || response.data;
        if (!Array.isArray(applications)) return;

        setAppliedPositionIds(
          new Set(applications.filter((a) => a.position?.id).map((a) => a.position.id))
        );
        setAppliedStartupIds(
          new Set(applications.filter((a) => a.startup?.id).map((a) => a.startup.id))
        );
      })
      .catch(() => {
        /* Badges are a nicety; never surface this. */
      });

    return () => {
      cancelled = true;
    };
  }, [user, isInvestor]);

  const positions = useMemo(() => {
    const q = normalizeText(filters.query);

    return allPositions.filter((position) => {
      const startup = position.startup || {};

      const matchesQuery =
        !q ||
        [position.title, position.description, startup.title, startup.description]
          .filter(Boolean)
          .some((value) => normalizeText(value).includes(q));

      const matchesCategory =
        !filters.category ||
        normalizeText(startup.category) === normalizeText(filters.category);

      // The Industry filter was rendered and clickable but missing from this
      // predicate entirely, so selecting one changed nothing.
      const matchesField =
        !filters.field || normalizeText(startup.field) === normalizeText(filters.field);

      const matchesPhase =
        !filters.phase ||
        canon(PHASE_ALIASES, startup.phase) === canon(PHASE_ALIASES, filters.phase);

      const matchesTeamSize =
        !filters.team_size ||
        canon(TEAM_SIZE_ALIASES, startup.team_size) ===
          canon(TEAM_SIZE_ALIASES, filters.team_size);

      return (
        matchesQuery && matchesCategory && matchesField && matchesPhase && matchesTeamSize
      );
    });
  }, [allPositions, filters]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filters]);

  const totalPages = Math.max(1, Math.ceil(positions.length / POSITIONS_PER_PAGE));
  const paginated = positions.slice(
    (currentPage - 1) * POSITIONS_PER_PAGE,
    currentPage * POSITIONS_PER_PAGE
  );

  const setFilter = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }));

  const clearFilters = () => {
    setFilters({ ...EMPTY_FILTERS });
    setSearchInput("");
  };

  const hasAnyFilter =
    Boolean(filters.query) || FILTER_GROUPS.some((g) => Boolean(filters[g.key]));

  const canApply = isStudent() || isEntrepreneur();

  return (
    <>
      <SEOHead
        title="Startup Collaboration Opportunities — Join a Startup Team"
        description="Browse startup collaboration opportunities on StartLnk. Join early-stage startups, find co-founders, and build innovative products. Startup team building for founders, developers, designers & marketers."
        canonical="https://startlnk.xyz/collaboration"
        og={{
          title: "Startup Collaboration Opportunities | StartLnk",
          description: "Find startup collaboration, join teams, and build your startup career.",
          url: "https://startlnk.xyz/collaboration",
        }}
        twitter={{
          title: "Startup Collaboration | StartLnk",
          description: "Join startup teams and collaborate with founders on innovative projects.",
        }}
        schema={[
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: "Startup Collaboration Opportunities",
            description: "Browse and join startup collaboration projects on StartLnk.",
            url: "https://startlnk.xyz/collaboration",
          },
        ]}
      />

      <div className={styles.page}>
        <a className="sl-skip-link" href="#results">
          Skip to results
        </a>

        <Navbar />

        <main className={styles.body}>
          <Container>
            <div className={styles.head}>
              <h1 className={styles.title}>Open roles</h1>
              <p className={styles.lede}>
                Positions at early-stage startups, with what you earn and how much
                time it asks for stated up front.
              </p>
            </div>

            <BrowseToolbar
              value={searchInput}
              onChange={setSearchInput}
              placeholder="Search roles by title, description or company"
              filterGroups={FILTER_GROUPS}
              filters={filters}
              onFilterChange={setFilter}
              onClearFilters={clearFilters}
              resultCount={positions.length}
              resultNoun="role"
              loading={loading}
            />

            <div id="results" className={styles.results}>
              {loading ? (
                <CardSkeletonGrid className={styles.grid} />
              ) : failed ? (
                <ResultsState
                  variant="error"
                  title="We couldn't load open roles"
                  body="The server didn't respond. Nothing is lost — try again in a moment."
                  action={<Button onClick={loadPositions}>Try again</Button>}
                />
              ) : positions.length === 0 ? (
                <ResultsState
                  title={hasAnyFilter ? "No roles match that" : "No open roles yet"}
                  body={
                    hasAnyFilter
                      ? "Try removing a filter or searching for something broader."
                      : "Once founders post positions, they'll appear here."
                  }
                  action={
                    hasAnyFilter && (
                      <Button variant="secondary" onClick={clearFilters}>
                        Clear filters
                      </Button>
                    )
                  }
                />
              ) : (
                <>
                  <div className={styles.grid}>
                    {paginated.map((position) => {
                      const startup = position.startup || {};
                      const appliedToPosition = appliedPositionIds.has(position.id);
                      const appliedToStartup =
                        startup.id && appliedStartupIds.has(startup.id);
                      const applied = appliedToPosition || appliedToStartup;
                      const startupId = normalizeId(startup.id);

                      return (
                        <StartupCard
                          key={position.id}
                          startup={startup}
                          title={position.title || "Open position"}
                          subtitle={`at ${startup.title || "a startup"}`}
                          description={
                            position.description || position.requirements || undefined
                          }
                          tag={startup.category ? formatLabel(startup.category) : undefined}
                          to={
                            canApply
                              ? `/apply-for-collaboration/${startupId}?position=${position.id}`
                              : getStartupDetailPath(startupId)
                          }
                          disabled={applied && canApply}
                          stats={[
                            {
                              label: "Earn through",
                              value: position.earn_through || startup.earn_through,
                            },
                            {
                              label: "Commitment",
                              value: position.time_commitment || startup.time_commitment,
                            },
                            { label: "Stage", value: startup.phase },
                          ]}
                          note={
                            applied && canApply
                              ? appliedToStartup && !appliedToPosition
                                ? "You've already applied to a position at this startup."
                                : "Applied"
                              : undefined
                          }
                        />
                      );
                    })}
                  </div>

                  <Pagination
                    page={currentPage}
                    totalPages={totalPages}
                    onChange={setCurrentPage}
                  />
                </>
              )}
            </div>
          </Container>
        </main>

        <Footer />
      </div>
    </>
  );
};

export default Collaboration;
export { Collaboration };
