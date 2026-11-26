import React, { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { Navbar } from "../../components/Navbar/Navbar";
import { Footer } from "../../components/Footer/Footer";
import BrowseToolbar from "../../components/BrowseToolbar/BrowseToolbar";
import StartupCard from "../../components/StartupCard/StartupCard";
import statsForStartup from "../../components/StartupCard/statsForStartup";
import { Button, Container } from "../../components/ui";
import ResultsState, { CardSkeletonGrid } from "../../components/ResultsState/ResultsState";
import useDarkSurface from "../../hooks/useDarkSurface";
import { firstName } from "../../utils/displayName";
import styles from "./SearchStartups.module.css";
import { searchAPI } from "../../utils/apiServices";
import { useAuth } from "../../contexts/AuthContext";

/* Values are sent to /api/search as-is and must not be relabelled. */
const FILTER_GROUPS = [
  {
    key: "type",
    title: "Listing type",
    options: [
      { value: "marketplace", label: "For sale" },
      { value: "collaboration", label: "Looking for team" },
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

const EMPTY_FILTERS = {
  query: "", category: "", type: "", phase: "",
  field: "", team_size: "", funding_stage: "",
};

const SearchStartups = () => {
  useDarkSurface();

  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();

  const initialQuery = searchParams.get("query") || searchParams.get("q") || "";

  const [startups, setStartups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [totalResults, setTotalResults] = useState(0);
  const [searchInput, setSearchInput] = useState(initialQuery);

  const [filters, setFilters] = useState({
    ...EMPTY_FILTERS,
    query: initialQuery,
    category: searchParams.get("category") || "",
    type: searchParams.get("type") || "",
    phase: searchParams.get("phase") || "",
    field: searchParams.get("field") || "",
    team_size: searchParams.get("team_size") || "",
    funding_stage: searchParams.get("funding_stage") || "",
  });

  // Debounced, so typing doesn't fire a request per keystroke.
  useEffect(() => {
    const handle = setTimeout(() => {
      setFilters((prev) =>
        prev.query === searchInput ? prev : { ...prev, query: searchInput }
      );
    }, 400);
    return () => clearTimeout(handle);
  }, [searchInput]);

  // Mirror filters into the URL so a filtered view survives a reload and can
  // be shared.
  useEffect(() => {
    const next = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) next.set(k, v);
    });
    setSearchParams(next, { replace: true });
  }, [filters, setSearchParams]);

  const performSearch = useCallback(async (activeFilters) => {
    setLoading(true);
    setFailed(false);
    try {
      const params = new URLSearchParams();
      Object.entries(activeFilters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });

      const response = await searchAPI.searchStartups(params.toString());
      const list = response?.data?.results || [];
      setStartups(list);
      setTotalResults(
        typeof response?.data?.count === "number" ? response.data.count : list.length
      );
    } catch (error) {
      // A failure used to fall through to "no results", blaming the user's
      // filters for a server problem.
      console.error("Search failed:", error);
      setFailed(true);
      setStartups([]);
      setTotalResults(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    performSearch(filters);
  }, [filters, performSearch]);

  const setFilter = (key, value) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const clearFilters = () => {
    setFilters({ ...EMPTY_FILTERS });
    setSearchInput("");
  };

  const greetingName = firstName(user);
  const hasAnyFilter =
    Boolean(filters.query) ||
    FILTER_GROUPS.some((g) => Boolean(filters[g.key]));

  return (
    <div className={styles.page}>
      <a className="sl-skip-link" href="#results">
        Skip to results
      </a>

      <Navbar />

      <main className={styles.body}>
        <Container>
          <div className={styles.head}>
            <h1 className={styles.greeting}>
              {greetingName ? `Welcome back, ${greetingName}` : "Explore startups"}
            </h1>
            <p className={styles.lede}>
              Browse ventures looking for a team, and startups up for sale.
            </p>
          </div>

          <BrowseToolbar
            value={searchInput}
            onChange={setSearchInput}
            placeholder="Search by name or industry"
            filterGroups={FILTER_GROUPS}
            filters={filters}
            onFilterChange={setFilter}
            onClearFilters={clearFilters}
            resultCount={totalResults}
            resultNoun="startup"
            loading={loading}
          />

          <div id="results" className={styles.results}>
            {loading ? (
              <CardSkeletonGrid className={styles.grid} />
            ) : failed ? (
              <ResultsState
                variant="error"
                title="We couldn't load startups"
                body="The search service didn't respond. Your filters are still here — try again in a moment."
                action={
                  <Button onClick={() => performSearch(filters)}>Try again</Button>
                }
              />
            ) : startups.length === 0 ? (
              <ResultsState
                title={hasAnyFilter ? "Nothing matches that yet" : "No startups listed yet"}
                body={
                  hasAnyFilter
                    ? "Try removing a filter or searching for something broader."
                    : "Once founders start listing, they'll show up here."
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
              <div className={styles.grid}>
                {startups.map((startup) => (
                  <StartupCard
                    key={startup.id}
                    startup={startup}
                    stats={statsForStartup(startup)}
                    tag={startup.type === "marketplace" ? "For sale" : "Looking for team"}
                  />
                ))}
              </div>
            )}
          </div>
        </Container>
      </main>

      <Footer />
    </div>
  );
};

export default SearchStartups;
export { SearchStartups };
