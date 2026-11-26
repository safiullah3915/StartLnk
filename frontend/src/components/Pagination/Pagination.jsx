import React from "react";
import PropTypes from "prop-types";
import styles from "./Pagination.module.css";
import cn from "../../utils/cn";

const Left = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m15 18-6-6 6-6" />
  </svg>
);

const Right = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m9 18 6-6-6-6" />
  </svg>
);

/** A window of at most three page numbers around the current page. */
function visiblePages(page, total) {
  if (total <= 3) return Array.from({ length: total }, (_, i) => i + 1);
  if (page <= 2) return [1, 2, 3];
  if (page >= total - 1) return [total - 2, total - 1, total];
  return [page - 1, page, page + 1];
}

/**
 * Pager for the browse lists.
 *
 * Changing page scrolls back to the top of the results rather than the top of
 * the document: with the search bar pinned, the document top is no longer
 * where the results begin.
 */
export default function Pagination({ page, totalPages, onChange, scrollTargetId = "results" }) {
  if (totalPages <= 1) return null;

  const go = (next) => {
    if (next < 1 || next > totalPages || next === page) return;
    onChange(next);

    const target = document.getElementById(scrollTargetId);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const pages = visiblePages(page, totalPages);

  return (
    <nav className={styles.nav} aria-label="Pagination">
      <button
        type="button"
        className={styles.btn}
        onClick={() => go(page - 1)}
        disabled={page === 1}
        aria-label="Previous page"
      >
        {Left}
      </button>

      <span className={styles.readout}>
        Page {page} of {totalPages}
      </span>

      {totalPages > 3 && page > 3 && (
        <span className={cn(styles.dots, styles.numbers)}>…</span>
      )}

      {pages.map((p) => (
        <button
          key={p}
          type="button"
          className={cn(styles.btn, styles.numbers, p === page && styles.current)}
          onClick={() => go(p)}
          aria-current={p === page ? "page" : undefined}
          aria-label={`Page ${p}`}
        >
          {p}
        </button>
      ))}

      {totalPages > 3 && page < totalPages - 2 && (
        <span className={cn(styles.dots, styles.numbers)}>…</span>
      )}

      <button
        type="button"
        className={styles.btn}
        onClick={() => go(page + 1)}
        disabled={page === totalPages}
        aria-label="Next page"
      >
        {Right}
      </button>
    </nav>
  );
}

Pagination.propTypes = {
  page: PropTypes.number.isRequired,
  totalPages: PropTypes.number.isRequired,
  onChange: PropTypes.func.isRequired,
  scrollTargetId: PropTypes.string,
};
