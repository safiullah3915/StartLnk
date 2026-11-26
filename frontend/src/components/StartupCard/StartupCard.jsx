import React from "react";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import styles from "./StartupCard.module.css";
import { Badge } from "../ui";
import cn from "../../utils/cn";
import { getStartupDetailPath, normalizeId } from "../../utils/idUtils";

const NetworkIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="5" r="2.2" />
    <circle cx="5" cy="17" r="2.2" />
    <circle cx="19" cy="17" r="2.2" />
    <path d="M10.4 6.8 6.6 14.9M13.6 6.8l3.8 8.1M7.2 17h9.6" />
  </svg>
);

/* A blank stat renders as "—" rather than "$0", which previously implied a
   startup had zero revenue when the field was simply never filled in. */
const show = (value) => {
  if (value === null || value === undefined) return "—";
  const str = String(value).trim();
  return str === "" ? "—" : str;
};

/**
 * One card for every startup listing.
 *
 * Replaces CollaborationCard and MarketPlaceCard, which were the same card
 * with different stat labels. `stats` is data, so the caller decides what the
 * three figures are.
 */
export default function StartupCard({
  startup,
  stats = [],
  tag,
  title,
  subtitle,
  description,
  matchPercentage,
  matchReasons,
  recommendationContext,
  to: toOverride,
  disabled = false,
  note,
}) {
  const id = normalizeId(startup?.id);

  const to = (() => {
    if (toOverride) return toOverride;
    const base = getStartupDetailPath(id);
    if (!recommendationContext?.sessionId) return base;

    const params = new URLSearchParams({
      recommendation_session_id: recommendationContext.sessionId,
    });
    if (recommendationContext.rank) {
      params.append("recommendation_rank", String(recommendationContext.rank));
    }
    return `${base}?${params.toString()}`;
  })();

  const body = (
    <>
      <div className={styles.header}>
        <div className={styles.identity}>
          <span className={styles.icon} aria-hidden="true">
            {NetworkIcon}
          </span>
          <div className={styles.titleBlock}>
            <h3 className={styles.title}>
              {title || startup?.title || "Untitled startup"}
            </h3>
            {(subtitle || startup?.owner?.full_name) && (
              <p className={styles.founder}>
                {subtitle || `by ${startup.owner.full_name}`}
              </p>
            )}
          </div>
        </div>

        <div className={styles.badges}>
          {tag && <Badge tone="neutral">{tag}</Badge>}
          {typeof matchPercentage === "number" && (
            <Badge tone="signal">{matchPercentage}% match</Badge>
          )}
        </div>
      </div>

      <p className={styles.description}>
        {description || startup?.description || "No description provided yet."}
      </p>

      {matchReasons?.length > 0 && (
        <div className={styles.reasons}>
          <p className={styles.reasonsTitle}>Why this matches</p>
          <div className={styles.reasonsList}>
            {matchReasons.slice(0, 2).map((reason) => (
              <span key={reason} className={styles.reason}>
                {reason}
              </span>
            ))}
          </div>
        </div>
      )}

      {stats.length > 0 && (
        <div className={styles.stats}>
          {stats.map((stat) => (
            <div key={stat.label} className={styles.stat}>
              <span className={styles.statLabel}>{stat.label}</span>
              <span className={styles.statValue} title={show(stat.value)}>
                {show(stat.value)}
              </span>
            </div>
          ))}
        </div>
      )}

      {note && <div className={styles.note}>{note}</div>}
    </>
  );

  // A card for something already acted on (an application already sent) is
  // not a link — it would promise an action that is no longer available.
  if (disabled) {
    return <div className={cn(styles.card, styles.cardStatic)}>{body}</div>;
  }

  return (
    <Link to={to} className={styles.card}>
      {body}
    </Link>
  );
}

StartupCard.propTypes = {
  startup: PropTypes.object,
  stats: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string.isRequired,
      value: PropTypes.any,
    })
  ),
  tag: PropTypes.string,
  matchPercentage: PropTypes.number,
  matchReasons: PropTypes.arrayOf(PropTypes.string),
  recommendationContext: PropTypes.object,
  title: PropTypes.string,
  subtitle: PropTypes.string,
  description: PropTypes.string,
  to: PropTypes.string,
  disabled: PropTypes.bool,
  note: PropTypes.node,
};
