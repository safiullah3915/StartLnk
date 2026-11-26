import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Navbar } from "../../components/Navbar/Navbar";
import { Footer } from "../../components/Footer/Footer";
import BrowseToolbar from "../../components/BrowseToolbar/BrowseToolbar";
import StartupCard from "../../components/StartupCard/StartupCard";
import statsForStartup from "../../components/StartupCard/statsForStartup";
import ResultsState, { CardSkeletonGrid } from "../../components/ResultsState/ResultsState";
import Pagination from "../../components/Pagination/Pagination";
import { Button, Container } from "../../components/ui";
import useDarkSurface from "../../hooks/useDarkSurface";
import styles from "./Favorites.module.css";
import { userAPI } from "../../utils/apiServices";

const ITEMS_PER_PAGE = 9;

const Favorites = () => {
  useDarkSurface();

  const [allFavorites, setAllFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await userAPI.getUserFavorites();
      // The API returns Favorite objects wrapping a `.startup`, paginated or not.
      const raw = res.data?.results || res.data || [];
      setAllFavorites(raw.map((fav) => fav.startup || fav).filter(Boolean));
    } catch (err) {
      console.error("Failed to load favorites:", err);
      setFailed(true);
      setAllFavorites([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /* Debounced. Previously the query only applied when you pressed Enter,
     which made this the one search on the site that behaved differently. */
  useEffect(() => {
    const handle = setTimeout(() => setQuery(searchInput), 300);
    return () => clearTimeout(handle);
  }, [searchInput]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allFavorites;
    return allFavorites.filter((s) =>
      [s.title, s.description, s.category]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [allFavorites, query]);

  useEffect(() => {
    setCurrentPage(1);
  }, [query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated = filtered.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  return (
    <div className={styles.page}>
      <a className="sl-skip-link" href="#results">
        Skip to results
      </a>

      <Navbar />

      <main className={styles.body}>
        <Container>
          <div className={styles.head}>
            <h1 className={styles.title}>Saved startups</h1>
            <p className={styles.lede}>
              Everything you&apos;ve bookmarked, in one place.
            </p>
          </div>

          <BrowseToolbar
            value={searchInput}
            onChange={setSearchInput}
            placeholder="Search your saved startups"
            resultCount={filtered.length}
            resultNoun="saved startup"
            resultNounPlural="saved startups"
            loading={loading}
          />

          <div id="results" className={styles.results}>
            {loading ? (
              <CardSkeletonGrid className={styles.grid} count={3} />
            ) : failed ? (
              <ResultsState
                variant="error"
                title="We couldn't load your saved startups"
                body="The server didn't respond. Try again in a moment."
                action={<Button onClick={load}>Try again</Button>}
              />
            ) : filtered.length === 0 ? (
              allFavorites.length === 0 ? (
                <ResultsState
                  icon="heart"
                  title="Nothing saved yet"
                  body="Tap the heart on any startup and it'll show up here for later."
                  action={
                    <Button to="/search" variant="primary">
                      Browse startups
                    </Button>
                  }
                />
              ) : (
                <ResultsState
                  title="Nothing matches that"
                  body="Try a different keyword."
                  action={
                    <Button variant="secondary" onClick={() => setSearchInput("")}>
                      Clear search
                    </Button>
                  }
                />
              )
            ) : (
              <>
                <div className={styles.grid}>
                  {paginated.map((startup) => (
                    <StartupCard
                      key={startup.id}
                      startup={startup}
                      stats={statsForStartup(startup)}
                      tag={startup.type === "marketplace" ? "For sale" : "Looking for team"}
                    />
                  ))}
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
  );
};

export default Favorites;
export { Favorites };
