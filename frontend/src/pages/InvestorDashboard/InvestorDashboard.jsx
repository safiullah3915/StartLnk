import React, { useState, useEffect, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { Navbar } from "../../components/Navbar/Navbar";
import { Footer } from "../../components/Footer/Footer";
import StartupCard from "../../components/StartupCard/StartupCard";
import ResultsState, { CardSkeletonGrid } from "../../components/ResultsState/ResultsState";
import { Button, Container } from "../../components/ui";
import useDarkSurface from "../../hooks/useDarkSurface";
import cn from "../../utils/cn";
import formatLabel from "../../utils/formatLabel";
import { userAPI, marketplaceAPI } from "../../utils/apiServices";
import { getStartupDetailPath } from "../../utils/idUtils";
import styles from "./InvestorDashboard.module.css";

const TABS = [
  ["favorites", "Saved"],
  ["interests", "Interests sent"],
  ["recommended", "New listings"],
];

const formatDate = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleDateString();
};

const listOf = (res) => {
  if (res?.data?.results) return res.data.results;
  return Array.isArray(res?.data) ? res.data : [];
};

const marketStats = (startup) => [
  { label: "Revenue", value: startup?.revenue || "—" },
  { label: "Profit", value: startup?.profit || "—" },
  { label: "Asking", value: startup?.asking_price || "—" },
];

const InvestorDashboard = () => {
  useDarkSurface();

  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "favorites";

  const [favorites, setFavorites] = useState([]);
  const [interests, setInterests] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const loadDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setFailed(false);

      const [favoritesRes, interestsRes, marketplaceRes] = await Promise.all([
        userAPI.getUserFavorites(),
        userAPI.getUserInterests(),
        marketplaceAPI.getMarketplace({ limit: 6 }),
      ]);

      setFavorites(listOf(favoritesRes));
      setInterests(listOf(interestsRes));
      setRecommended(marketplaceRes.data?.results || []);
    } catch (error) {
      console.error("Failed to load investor dashboard:", error);
      setFailed(true);
      toast.error("Couldn't load your dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  /* The tab lives in the URL, so a tab is linkable and the back button works.
     The old copy mirrored it into state and kept the two in sync by hand. */
  const selectTab = (tab) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", tab);
    setSearchParams(next, { replace: true });
  };

  const renderTab = () => {
    if (loading) return <CardSkeletonGrid count={3} />;

    if (failed) {
      return (
        <ResultsState
          variant="error"
          title="Couldn't load your dashboard"
          body="Something went wrong on the way. Try again in a moment."
          action={<Button onClick={loadDashboardData}>Try again</Button>}
        />
      );
    }

    if (activeTab === "favorites") {
      if (favorites.length === 0) {
        return (
          <ResultsState
            variant="heart"
            title="Nothing saved yet"
            body="Save a startup from the marketplace and it waits for you here."
            action={<Button to="/marketplace">Browse the marketplace</Button>}
          />
        );
      }
      return (
        <div className={styles.grid}>
          {favorites.map((fav) => {
            const startup = fav.startup || fav;
            return (
              <StartupCard
                key={fav.id || startup.id}
                startup={startup}
                tag={startup.category ? formatLabel(startup.category) : undefined}
                stats={marketStats(startup)}
              />
            );
          })}
        </div>
      );
    }

    if (activeTab === "interests") {
      if (interests.length === 0) {
        return (
          <ResultsState
            variant="empty"
            title="No interests sent"
            body="When you tell a founder you're interested, it shows up here with your message."
            action={<Button to="/marketplace">Find something to back</Button>}
          />
        );
      }
      return (
        <div className={styles.list}>
          {interests.map((interest) => (
            <article key={interest.id} className={styles.interest}>
              <div className={styles.interestBody}>
                <h3 className={styles.interestTitle}>
                  {interest.startup?.title || "Startup"}
                </h3>
                <p className={styles.interestMeta}>
                  {interest.startup?.category
                    ? `${formatLabel(interest.startup.category)} · `
                    : ""}
                  Sent {formatDate(interest.created_at)}
                </p>
                {interest.message && (
                  <p className={styles.interestMessage}>{interest.message}</p>
                )}
              </div>
              {interest.startup?.id && (
                <Button
                  to={getStartupDetailPath(interest.startup.id)}
                  variant="secondary"
                  size="sm"
                >
                  View startup
                </Button>
              )}
            </article>
          ))}
        </div>
      );
    }

    if (recommended.length === 0) {
      return (
        <ResultsState
          variant="empty"
          title="Nothing new right now"
          body="New listings appear here as founders put startups up for sale."
        />
      );
    }
    return (
      <div className={styles.grid}>
        {recommended.map((startup) => (
          <StartupCard
            key={startup.id}
            startup={startup}
            tag={startup.category ? formatLabel(startup.category) : undefined}
            stats={marketStats(startup)}
          />
        ))}
      </div>
    );
  };

  return (
    <div className={styles.page}>
      <Navbar />

      <main className={styles.body}>
        <Container>
          <div className={styles.head}>
            <h1 className={styles.title}>Your dashboard</h1>
            <p className={styles.lede}>
              What you&apos;ve saved, who you&apos;ve contacted, and what&apos;s
              newly on the market.
            </p>
          </div>

          <div className={styles.stats}>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Saved</span>
              <span className={styles.statNumber}>{favorites.length}</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Interests sent</span>
              <span className={styles.statNumber}>{interests.length}</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Open listings</span>
              <span className={styles.statNumber}>{recommended.length}</span>
            </div>
          </div>

          <div className={styles.tabs} role="tablist">
            {TABS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={activeTab === key}
                className={cn(styles.tab, activeTab === key && styles.tabActive)}
                onClick={() => selectTab(key)}
              >
                {label}
              </button>
            ))}
          </div>

          {renderTab()}

          <div className={styles.actions}>
            <Link to="/marketplace" className={styles.action}>
              <span className={styles.actionTitle}>Marketplace</span>
              <span className={styles.actionBody}>
                Every startup currently for sale.
              </span>
            </Link>
            <Link to="/search" className={styles.action}>
              <span className={styles.actionTitle}>Explore</span>
              <span className={styles.actionBody}>
                Browse everything on the platform.
              </span>
            </Link>
            <Link to="/message" className={styles.action}>
              <span className={styles.actionTitle}>Messages</span>
              <span className={styles.actionBody}>Talk to founders directly.</span>
            </Link>
          </div>
        </Container>
      </main>

      <Footer />
    </div>
  );
};

export default InvestorDashboard;
