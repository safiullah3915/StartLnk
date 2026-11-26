import React from "react";
import PropTypes from "prop-types";
import styles from "./ResultsState.module.css";
import cn from "../../utils/cn";
import { Skeleton } from "../ui";

const ICONS = {
  empty: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5M8 11h6" />
    </svg>
  ),
  error: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
      <path d="M12 9v4M12 17h.01" />
    </svg>
  ),
  heart: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21.2l7.8-7.8 1.1-1.1a5.5 5.5 0 0 0 0-7.8z" />
    </svg>
  ),
  people: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
};

/**
 * Empty or error state for a results list. An empty screen is a place to tell
 * someone what to do next, so every use supplies an action where one exists.
 */
export default function ResultsState({
  variant = "empty",
  icon,
  title,
  body,
  action,
}) {
  return (
    <div className={cn(styles.state, variant === "error" && styles.error)}>
      <span className={styles.icon}>{ICONS[icon] || ICONS[variant] || ICONS.empty}</span>
      <h2 className={styles.title}>{title}</h2>
      {body && <p className={styles.body}>{body}</p>}
      {action}
    </div>
  );
}

ResultsState.propTypes = {
  variant: PropTypes.oneOf(["empty", "error"]),
  icon: PropTypes.oneOf(["empty", "error", "heart", "people"]),
  title: PropTypes.node.isRequired,
  body: PropTypes.node,
  action: PropTypes.node,
};

/** Placeholder matching the shape of a StartupCard, so layout doesn't jump
 *  when the data lands. */
export function CardSkeleton() {
  return (
    <div className={styles.skeletonCard}>
      <div className={styles.skeletonHead}>
        <Skeleton variant="block" width="2.5rem" height="2.5rem" />
        <div className={styles.skeletonText}>
          <Skeleton variant="text" width="70%" />
          <Skeleton variant="text" width="40%" style={{ marginTop: 8 }} />
        </div>
      </div>
      <Skeleton variant="text" width="100%" />
      <Skeleton variant="text" width="92%" />
      <Skeleton variant="text" width="58%" />
      <div className={styles.skeletonStats}>
        <Skeleton variant="text" height="1.75rem" />
        <Skeleton variant="text" height="1.75rem" />
        <Skeleton variant="text" height="1.75rem" />
      </div>
    </div>
  );
}

export function CardSkeletonGrid({ count = 6, className }) {
  return (
    <div className={className}>
      {Array.from({ length: count }, (_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

CardSkeletonGrid.propTypes = {
  count: PropTypes.number,
  className: PropTypes.string,
};
