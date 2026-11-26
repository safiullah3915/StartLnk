import React, { useState } from "react";
import PropTypes from "prop-types";
import { Avatar, Badge, Button } from "../ui";
import { displayName } from "../../utils/displayName";
import styles from "./ApplicantCard.module.css";

const LETTER_PREVIEW_WORDS = 60;

const STATUS_TONE = {
  approved: "success",
  rejected: "danger",
  declined: "danger",
  withdrawn: "neutral",
};

const formatDate = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? "—"
    : parsed.toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
};

const titleCase = (s) =>
  s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : "Pending";

function CoverLetter({ text }) {
  const [expanded, setExpanded] = useState(false);
  if (!text) return null;

  const words = text.trim().split(/\s+/);
  const long = words.length > LETTER_PREVIEW_WORDS;
  const shown =
    expanded || !long ? text : `${words.slice(0, LETTER_PREVIEW_WORDS).join(" ")}…`;

  return (
    <div className={styles.letter}>
      <span className={styles.letterLabel}>Cover letter</span>
      <p className={styles.letterText}>{shown}</p>
      {long && (
        <button
          type="button"
          className={styles.toggle}
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? "Show less" : "Read the full letter"}
        </button>
      )}
    </div>
  );
}

CoverLetter.propTypes = { text: PropTypes.string };

/**
 * One application, with the approve/decline decision attached.
 *
 * `filled` means another applicant has already been approved for the same
 * position, so this one can no longer be taken — the card says so rather than
 * showing a button that would fail.
 */
export default function ApplicantCard({ application, filled = false, onDecide }) {
  const applicant = application.applicant || {};
  const status = (application.status || "pending").toLowerCase();
  const name = displayName(applicant) || "Unknown";

  return (
    <article className={styles.card}>
      <div className={styles.head}>
        <div className={styles.who}>
          <Avatar src={applicant.profile_picture} name={name} size="lg" ring />
          <div className={styles.names}>
            <h3 className={styles.name}>{name}</h3>
            {applicant.username && (
              <p className={styles.handle}>@{applicant.username}</p>
            )}
          </div>
        </div>

        <div className={styles.meta}>
          <span className={styles.applied}>
            Applied {formatDate(application.created_at)}
          </span>
          <Badge tone={STATUS_TONE[status] || "warning"}>{titleCase(status)}</Badge>
        </div>
      </div>

      <div className={styles.facts}>
        <div className={styles.fact}>
          <span className={styles.factLabel}>Already building</span>
          <span className={styles.factValue}>
            <span className={styles.factStrong}>
              {application.active_commitments || 0}
            </span>{" "}
            {application.active_commitments === 1 ? "other startup" : "other startups"}
          </span>
        </div>

        <div className={styles.fact}>
          <span className={styles.factLabel}>Resume</span>
          {/* Previously a download button rendered unconditionally, so an
              applicant with no CV got a link pointing at undefined. */}
          {application.resume_url ? (
            <div className={styles.resumeRow}>
              <span className={styles.resumeName}>
                {applicant.username ? `${applicant.username}.pdf` : "Resume"}
              </span>
              <Button
                href={application.resume_url}
                target="_blank"
                rel="noopener noreferrer"
                variant="secondary"
                size="sm"
              >
                Download
              </Button>
            </div>
          ) : (
            <span className={styles.factValue}>Not attached</span>
          )}
        </div>
      </div>

      <CoverLetter text={application.cover_letter} />

      {status === "pending" &&
        (filled ? (
          <p className={styles.note}>
            Someone has already been approved for this role, so it can&apos;t take
            another.
          </p>
        ) : (
          <div className={styles.actions}>
            <Button onClick={() => onDecide?.("approve", application, name)}>
              Approve
            </Button>
            <Button
              variant="ghost"
              onClick={() => onDecide?.("decline", application, name)}
            >
              Decline
            </Button>
          </div>
        ))}
    </article>
  );
}

ApplicantCard.propTypes = {
  application: PropTypes.object.isRequired,
  filled: PropTypes.bool,
  onDecide: PropTypes.func,
};
