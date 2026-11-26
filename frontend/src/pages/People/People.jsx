import React, { useState, useEffect, useCallback, useRef } from "react";
import SEOHead from "../../components/SEOHead/SEOHead";
import { Navbar } from "../../components/Navbar/Navbar";
import { Footer } from "../../components/Footer/Footer";
import BrowseToolbar from "../../components/BrowseToolbar/BrowseToolbar";
import ResultsState from "../../components/ResultsState/ResultsState";
import Pagination from "../../components/Pagination/Pagination";
import { Avatar, Button, Container, Skeleton } from "../../components/ui";
import useDarkSurface from "../../hooks/useDarkSurface";
import cn from "../../utils/cn";
import styles from "./People.module.css";
import { userAPI } from "../../utils/apiServices";

const PEOPLE_PER_PAGE = 6;
/* How long a panel must stay open before it counts as a real profile view
   rather than a mis-click. Unchanged from the original. */
const VIEW_DWELL_MS = 3000;

const Icon = {
  github: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.8.1-.7.1-.7 1.2.1 1.9 1.2 1.9 1.2 1.1 1.9 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3z"/></svg>
  ),
  linkedin: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.05c.53-1 1.82-2.05 3.75-2.05C20.4 8.65 21 11 21 14.25V21h-4v-6c0-1.43-.03-3.27-2-3.27-2 0-2.3 1.56-2.3 3.17V21H9z"/></svg>
  ),
  globe: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z"/></svg>
  ),
  mail: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
  ),
  close: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
  ),
  star: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.9L12 17.8 5.8 21l1.2-6.9-5-4.9 6.9-1z"/></svg>
  ),
  heart: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21.2l7.8-7.8 1.1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>
  ),
  briefcase: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>
  ),
};

/** Entries may be plain strings or {title, description}. */
const entryTitle = (e) => (typeof e === "string" ? e : e?.title);
const entryDesc = (e) => (typeof e === "object" ? e?.description : "");
const hasEntries = (list) =>
  Array.isArray(list) && list.some((e) => String(entryTitle(e) || "").trim());

function SocialLinks({ person, className, itemClassName }) {
  const links = [
    { href: person.github_url, label: "GitHub", icon: Icon.github },
    { href: person.linkedin_url, label: "LinkedIn", icon: Icon.linkedin },
    { href: person.website, label: "Website", icon: Icon.globe },
  ].filter((l) => l.href);

  if (links.length === 0) return null;

  return (
    <div className={className}>
      {links.map((l) => (
        <a
          key={l.label}
          href={l.href}
          target="_blank"
          rel="noreferrer"
          className={itemClassName}
          aria-label={`${person.username} on ${l.label}`}
          onClick={(e) => e.stopPropagation()}
        >
          {l.icon}
        </a>
      ))}
    </div>
  );
}

function PersonCard({ person, isSelected, onOpen }) {
  const name = person.full_name || person.username;

  return (
    <article className={cn(styles.card, isSelected && styles.cardActive)}>
      <div className={styles.cardHead}>
        <Avatar src={person.profile_picture} name={name} size="lg" />
        <div className={styles.names}>
          <p className={styles.name}>{name}</p>
          {person.full_name && (
            <p className={styles.handle}>@{person.username}</p>
          )}
          {person.location && (
            <p className={styles.location}>{person.location}</p>
          )}
        </div>
      </div>

      {person.bio?.trim() && <p className={styles.bio}>{person.bio}</p>}

      <div className={styles.cardFoot}>
        <SocialLinks
          person={person}
          className={styles.socials}
          itemClassName={styles.social}
        />
        <Button variant="secondary" size="sm" onClick={() => onOpen(person)}>
          View profile
        </Button>
      </div>
    </article>
  );
}

function PersonPanel({ person, onClose }) {
  const name = person.full_name || person.username;
  const sections = [
    { key: "references", title: "Top skills", icon: Icon.star, list: person.references },
    { key: "skills", title: "Skills & hobbies", icon: Icon.heart, list: person.skills },
    { key: "experience", title: "Experience", icon: Icon.briefcase, list: person.experience },
  ].filter((s) => hasEntries(s.list));

  const meta = [
    Array.isArray(person.selected_regions) && person.selected_regions.length
      ? person.selected_regions.join(", ")
      : "",
    person.location,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      className={styles.panel}
      role="dialog"
      aria-modal="true"
      aria-label={`${name}'s profile`}
    >
      <div className={styles.panelTop}>
        <span className={styles.panelLabel}>Member profile</span>
        <button
          type="button"
          className={styles.panelClose}
          onClick={onClose}
          aria-label="Close profile"
        >
          {Icon.close}
        </button>
      </div>

      <div className={styles.panelHero}>
        <Avatar src={person.profile_picture} name={name} size="xl" />
        <h2 className={styles.panelName}>{name}</h2>
        {person.full_name && <p className={styles.panelMeta}>@{person.username}</p>}
        {meta && <p className={styles.panelMeta}>{meta}</p>}

        <div className={styles.panelSocials}>
          <SocialLinks
            person={person}
            className={styles.socials}
            itemClassName={styles.social}
          />
          {person.email && (
            <a
              href={`mailto:${person.email}`}
              className={styles.social}
              aria-label={`Email ${name}`}
            >
              {Icon.mail}
            </a>
          )}
        </div>
      </div>

      <div className={styles.panelContent}>
        {person.bio?.trim() && (
          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>Biography</h3>
            <p className={styles.text}>{person.bio}</p>
          </section>
        )}

        {sections.map((section) => (
          <section key={section.key} className={styles.section}>
            <h3 className={styles.sectionTitle}>
              {section.icon}
              {section.title}
            </h3>
            {section.list.map((entry, i) => {
              const title = entryTitle(entry);
              if (!title) return null;
              const desc = entryDesc(entry);
              return (
                <div key={`${title}-${i}`} className={styles.item}>
                  <strong className={styles.itemTitle}>{title}</strong>
                  {desc && <p className={styles.itemDesc}>{desc}</p>}
                </div>
              );
            })}
          </section>
        ))}
      </div>
    </div>
  );
}

const People = () => {
  useDarkSurface();

  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [selected, setSelected] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const viewTimerRef = useRef(null);

  const fetchPeople = useCallback(async (q = "") => {
    try {
      setLoading(true);
      setFailed(false);
      const res = await userAPI.getPeople(q);
      setPeople(res.data?.results || []);
      setCurrentPage(1);
    } catch {
      setFailed(true);
      setPeople([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounced search.
  useEffect(() => {
    const handle = setTimeout(() => fetchPeople(searchInput), 400);
    return () => clearTimeout(handle);
  }, [searchInput, fetchPeople]);

  // Escape closes the panel.
  useEffect(() => {
    if (!selected) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setSelected(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selected]);

  // Lock the page behind the panel.
  useEffect(() => {
    if (!selected) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [selected]);

  useEffect(
    () => () => {
      if (viewTimerRef.current) clearTimeout(viewTimerRef.current);
    },
    []
  );

  const openPerson = (person) => {
    if (viewTimerRef.current) {
      clearTimeout(viewTimerRef.current);
      viewTimerRef.current = null;
    }

    if (selected?.id === person.id) {
      setSelected(null);
      return;
    }

    setSelected(person);
    // Only counts as a view once the panel has been open a while.
    viewTimerRef.current = setTimeout(() => {
      userAPI.recordProfileView(person.id).catch(() => {});
      viewTimerRef.current = null;
    }, VIEW_DWELL_MS);
  };

  const totalPages = Math.max(1, Math.ceil(people.length / PEOPLE_PER_PAGE));
  const paginated = people.slice(
    (currentPage - 1) * PEOPLE_PER_PAGE,
    currentPage * PEOPLE_PER_PAGE
  );

  return (
    <>
      <SEOHead
        title="Startup Founders, Developers & Investors Directory"
        description="Discover founders, co-founders, developers, designers, investors, and startup professionals on StartLnk. Build your startup network and find the right people for your team."
        canonical="https://startlnk.xyz/people"
        og={{
          title: "Startup Network Directory | StartLnk",
          description: "Find founders, developers, designers and investors.",
          url: "https://startlnk.xyz/people",
        }}
      />

      <div className={styles.page}>
        <a className="sl-skip-link" href="#results">
          Skip to results
        </a>

        <Navbar />

        <main className={styles.body}>
          <Container>
            <div className={styles.head}>
              <h1 className={styles.title}>Network</h1>
              <p className={styles.lede}>
                Founders, builders and investors on StartLnk. Open a profile to
                see what someone works on.
              </p>
            </div>

            <BrowseToolbar
              value={searchInput}
              onChange={setSearchInput}
              placeholder="Search people by name, skill or location"
              resultCount={people.length}
              resultNoun="person"
              resultNounPlural="people"
              loading={loading}
            />

            <div id="results" className={styles.results}>
              {loading ? (
                <div className={styles.grid}>
                  {Array.from({ length: 6 }, (_, i) => (
                    <div key={i} className={styles.card}>
                      <div className={styles.cardHead}>
                        <Skeleton variant="circle" width="3.25rem" height="3.25rem" />
                        <div style={{ flex: 1 }}>
                          <Skeleton variant="text" width="60%" />
                          <Skeleton variant="text" width="35%" style={{ marginTop: 8 }} />
                        </div>
                      </div>
                      <Skeleton variant="text" width="100%" style={{ marginTop: 16 }} />
                      <Skeleton variant="text" width="80%" style={{ marginTop: 8 }} />
                    </div>
                  ))}
                </div>
              ) : failed ? (
                <ResultsState
                  variant="error"
                  title="We couldn't load the network"
                  body="The server didn't respond. Try again in a moment."
                  action={<Button onClick={() => fetchPeople(searchInput)}>Try again</Button>}
                />
              ) : people.length === 0 ? (
                <ResultsState
                  icon="people"
                  title={searchInput ? "Nobody matches that" : "No one here yet"}
                  body={
                    searchInput
                      ? "Try a different name, skill or location."
                      : "People appear here once they make their profile public in account settings."
                  }
                  action={
                    searchInput && (
                      <Button variant="secondary" onClick={() => setSearchInput("")}>
                        Clear search
                      </Button>
                    )
                  }
                />
              ) : (
                <>
                  <div className={styles.grid}>
                    {paginated.map((person) => (
                      <PersonCard
                        key={person.id}
                        person={person}
                        isSelected={selected?.id === person.id}
                        onOpen={openPerson}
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

      {selected && (
        <>
          <div
            className={styles.scrim}
            onClick={() => setSelected(null)}
            aria-hidden="true"
          />
          <PersonPanel person={selected} onClose={() => setSelected(null)} />
        </>
      )}
    </>
  );
};

export default People;
export { People };
