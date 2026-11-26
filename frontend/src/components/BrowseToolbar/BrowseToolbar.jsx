import React, { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import styles from "./BrowseToolbar.module.css";
import cn from "../../utils/cn";
import { Button, Chip } from "../ui";

const SearchIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.35-4.35" />
  </svg>
);

const CloseIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);

const FilterIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" />
  </svg>
);

/**
 * Sticky search and filter bar for the browse pages.
 *
 * The bar stays pinned below the navbar as the page scrolls, so changing a
 * search never means scrolling back to the top. Previously each page hid its
 * search behind a "Show Search" toggle at the very top of the document, so on
 * a long results list the control was both hidden and out of reach.
 *
 * Search is always visible. Filters stay collapsed, since they are the less
 * frequent action, but any active ones are listed as removable chips so the
 * result count is never unexplained with the panel shut.
 */
export default function BrowseToolbar({
  value,
  onChange,
  placeholder = "Search",
  filterGroups = [],
  filters = {},
  onFilterChange,
  onClearFilters,
  resultCount,
  resultNoun = "result",
  resultNounPlural,
  loading = false,
  children,
}) {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const sentinelRef = useRef(null);
  const barRef = useRef(null);

  /* Close the filter panel on a click outside it or on Escape. It used to
     stay open until the Filters button was pressed a second time, which
     meant hunting back up to the button to dismiss it. */
  useEffect(() => {
    if (!open) return undefined;

    const onPointerDown = (event) => {
      if (barRef.current && !barRef.current.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  /* Detects the moment the bar parks against the navbar, purely so it can
     grow a bottom edge then and not before. An IntersectionObserver on a
     zero-height sentinel costs nothing per frame, unlike a scroll handler. */
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return undefined;

    const navbarHeight =
      parseInt(
        getComputedStyle(document.documentElement).getPropertyValue(
          "--sl-navbar-height"
        ),
        10
      ) || 72;

    const observer = new IntersectionObserver(
      ([entry]) => setPinned(!entry.isIntersecting),
      { rootMargin: `-${navbarHeight + 1}px 0px 0px 0px`, threshold: 0 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const activeFilters = filterGroups.flatMap((group) => {
    const current = filters[group.key];
    if (!current) return [];
    const option = group.options.find((o) => o.value === current);
    return [{ key: group.key, value: current, label: option?.label || current }];
  });

  const hasFilters = filterGroups.length > 0;
  const plural = resultNounPlural || `${resultNoun}s`;

  return (
    <>
      {/* Zero-height marker just above the bar; when it scrolls out of view
          behind the navbar, the bar has parked. */}
      <div ref={sentinelRef} aria-hidden="true" />

      <div ref={barRef} className={cn(styles.sticky, pinned && styles.pinned)}>
        <div className={styles.row}>
          <div className={styles.field}>
            <span className={styles.fieldIcon}>{SearchIcon}</span>
            <input
              type="search"
              className={styles.input}
              placeholder={placeholder}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              aria-label={placeholder}
            />
            {value && (
              <button
                type="button"
                className={styles.clear}
                onClick={() => onChange("")}
                aria-label="Clear search"
              >
                {CloseIcon}
              </button>
            )}
          </div>

          {hasFilters && (
            <Button
              variant={open ? "outline" : "secondary"}
              size="lg"
              className={styles.toggle}
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls="sl-browse-filters"
              iconLeft={FilterIcon}
            >
              Filters
              {activeFilters.length > 0 && (
                <span className={styles.count}>{activeFilters.length}</span>
              )}
            </Button>
          )}

          {children}
        </div>

        {activeFilters.length > 0 && (
          <div className={styles.active}>
            <span className={styles.activeLabel}>Filtering by</span>
            {activeFilters.map((f) => (
              <Chip
                key={`${f.key}-${f.value}`}
                label={f.label}
                selected
                removable
                onClick={() => onFilterChange(f.key, "")}
              />
            ))}
            <Button variant="ghost" size="sm" onClick={onClearFilters}>
              Clear all
            </Button>
          </div>
        )}

        {open && hasFilters && (
          <div className={styles.panel} id="sl-browse-filters">
            <div className={styles.panelGrid}>
              {filterGroups.map((group) => (
                <div key={group.key} className={styles.group}>
                  <h2 className={styles.groupTitle}>{group.title}</h2>
                  <div className={styles.chips}>
                    {group.options.map((option) => (
                      <Chip
                        key={option.value}
                        label={option.label}
                        selected={filters[group.key] === option.value}
                        // Clicking the active option clears it, so no group
                        // needs a separate "All" entry.
                        onClick={() =>
                          onFilterChange(
                            group.key,
                            filters[group.key] === option.value ? "" : option.value
                          )
                        }
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className={styles.panelFoot}>
              <Button
                variant="secondary"
                onClick={onClearFilters}
                disabled={activeFilters.length === 0 && !value}
              >
                Clear all filters
              </Button>
            </div>
          </div>
        )}
      </div>

      <p className={styles.results} aria-live="polite">
        {loading ? (
          "Searching…"
        ) : (
          <>
            <strong>{resultCount}</strong>{" "}
            {resultCount === 1 ? resultNoun : plural}
            {value && <> for “{value}”</>}
          </>
        )}
      </p>
    </>
  );
}

BrowseToolbar.propTypes = {
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  placeholder: PropTypes.string,
  filterGroups: PropTypes.array,
  filters: PropTypes.object,
  onFilterChange: PropTypes.func,
  onClearFilters: PropTypes.func,
  resultCount: PropTypes.number,
  resultNoun: PropTypes.string,
  resultNounPlural: PropTypes.string,
  loading: PropTypes.bool,
  children: PropTypes.node,
};
