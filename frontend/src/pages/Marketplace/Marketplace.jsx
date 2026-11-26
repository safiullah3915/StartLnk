import React, { useState, useEffect, useCallback, useMemo } from "react";
import SEOHead from "../../components/SEOHead/SEOHead";
import { Navbar } from "../../components/Navbar/Navbar";
import { Footer } from "../../components/Footer/Footer";
import BrowseToolbar from "../../components/BrowseToolbar/BrowseToolbar";
import ResultsState, { CardSkeletonGrid } from "../../components/ResultsState/ResultsState";
import Pagination from "../../components/Pagination/Pagination";
import StartupCard from "../../components/StartupCard/StartupCard";
import { Button, Container } from "../../components/ui";
import useDarkSurface from "../../hooks/useDarkSurface";
import formatLabel from "../../utils/formatLabel";
import { marketplaceAPI } from "../../utils/apiServices";
import styles from "./Marketplace.module.css";

const PER_PAGE = 9;

const CATEGORIES = [
  "saas",
  "ecommerce",
  "agency",
  "legal",
  "marketplace",
  "media",
  "platform",
  "real_estate",
  "robotics",
  "software",
  "web3",
  "crypto",
  "other",
];

/* Sort was two separate dropdowns (field, then direction) that could be set to
   combinations nobody wants, like "price, oldest first". One list of the four
   orderings people actually use is easier to read and can't go wrong. */
const SORTS = [
  { value: "date:desc", label: "Newest" },
  { value: "date:asc", label: "Oldest" },
  { value: "revenue:desc", label: "Highest revenue" },
  { value: "price:asc", label: "Lowest price" },
];

const FILTER_GROUPS = [
  {
    key: "sort",
    title: "Sort by",
    options: SORTS,
  },
  {
    key: "category",
    title: "Category",
    options: CATEGORIES.map((c) => ({ value: c, label: formatLabel(c) })),
  },
];

const Marketplace = () => {
  useDarkSurface();

  const [startups, setStartups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({ sort: "", category: "" });

  const loadStartups = useCallback(async () => {
    try {
      setLoading(true);
      setFailed(false);

      // An empty sort is the default ordering, newest first.
      const [sortBy, order] = (filters.sort || "date:desc").split(":");
      const params = { sortBy, order };
      if (filters.category) params.category = filters.category;

      const response = await marketplaceAPI.getMarketplace(params);
      setStartups(response.data.results || []);
      setPage(1);
    } catch (error) {
      console.error("Failed to load startups:", error);
      setStartups([]);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [filters.sort, filters.category]);

  useEffect(() => {
    loadStartups();
  }, [loadStartups]);

  /* The marketplace had no search at all — only three dropdowns. Filtering on
     what's already loaded needs no API change and keeps the sticky search bar
     consistent with every other browse page. */
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return startups;
    return startups.filter((s) =>
      [s.title, s.description, s.field, s.category]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [startups, query]);

  const totalPages = Math.max(1, Math.ceil(visible.length / PER_PAGE));
  const shown = visible.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const clearFilters = () => {
    setFilters({ sort: "", category: "" });
    setQuery("");
    setPage(1);
  };

  return (
    <div className={styles.page}>
      <SEOHead
        title="Startup Marketplace — Buy & Sell Startups"
        description="Discover startups for sale on StartLnk Marketplace. Buy established startups, SaaS products, ecommerce businesses, and digital assets. Connect with founders and investors."
        canonical="https://startlnk.xyz/marketplace"
        og={{
          title: "Startup Marketplace — Buy & Sell Startups | StartLnk",
          description:
            "Browse startups for sale, investment opportunities, and digital businesses.",
          url: "https://startlnk.xyz/marketplace",
        }}
        twitter={{
          title: "Startup Marketplace | StartLnk",
          description:
            "Buy and sell startups. Discover investment opportunities on StartLnk.",
        }}
        schema={[
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: "StartLnk Startup Marketplace",
            description: "Startups and digital businesses for sale.",
            url: "https://startlnk.xyz/marketplace",
          },
        ]}
      />
      <Navbar />

      <main className={styles.body}>
        <Container>
          <div className={styles.head}>
            <h1 className={styles.title}>Marketplace</h1>
            <p className={styles.lede}>
              Startups and digital businesses for sale, with the figures behind
              them.
            </p>
          </div>

          <BrowseToolbar
            value={query}
            onChange={setQuery}
            placeholder="Search by name, industry or what it does"
            filterGroups={FILTER_GROUPS}
            filters={filters}
            onFilterChange={handleFilterChange}
            onClearFilters={clearFilters}
            resultCount={visible.length}
            resultNoun="listing"
            resultNounPlural="listings"
            loading={loading}
          />

          <div id="results" className={styles.results}>
            {loading ? (
              <CardSkeletonGrid count={6} />
            ) : failed ? (
              <ResultsState
                variant="error"
                title="Couldn't load the marketplace"
                body="Something went wrong on the way. Try again in a moment."
                action={<Button onClick={loadStartups}>Try again</Button>}
              />
            ) : visible.length === 0 ? (
              <ResultsState
                variant="empty"
                title={query ? "Nothing matches that" : "No listings yet"}
                body={
                  query
                    ? "Try a different word, or clear the filters."
                    : "Startups put up for sale appear here."
                }
                action={
                  (query || filters.category) && (
                    <Button variant="secondary" onClick={clearFilters}>
                      Clear search and filters
                    </Button>
                  )
                }
              />
            ) : (
              <>
                <div className={styles.grid}>
                  {shown.map((startup) => (
                    <StartupCard
                      key={startup.id}
                      startup={startup}
                      tag={startup.category ? formatLabel(startup.category) : undefined}
                      stats={[
                        { label: "Revenue", value: startup.revenue || "—" },
                        { label: "Profit", value: startup.profit || "—" },
                        {
                          label: "Asking",
                          value: startup.asking_price || "—",
                        },
                      ]}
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
    </div>
  );
};

export default Marketplace;

/* App.jsx lazy-loads this route by name:
   import('./pages/Marketplace/Marketplace').then(m => ({ default: m.Marketplace }))
   so the named export has to exist alongside the default. */
export { Marketplace };
