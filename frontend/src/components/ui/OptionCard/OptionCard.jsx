import React from "react";
import PropTypes from "prop-types";
import cn from "../../../utils/cn";
import styles from "./OptionCard.module.css";

const Tick = (
  <svg viewBox="0 0 12 10" fill="none" className={styles.markerTick} aria-hidden="true">
    <path d="M1 5l3.2 3.2L11 1.4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/**
 * A labelled, selectable card for choice questions that need a line of
 * explanation under each option.
 *
 * Wraps a real <input type="radio|checkbox">, so arrow-key navigation within
 * a radio group, form semantics and screen-reader announcements all come from
 * the browser rather than being reimplemented with div handlers.
 */
export default function OptionCard({
  label,
  hint,
  selected = false,
  onChange,
  name,
  value,
  multiple = false,
  className,
}) {
  return (
    <label className={cn(styles.card, selected && styles.selected, className)}>
      <input
        className={styles.input}
        type={multiple ? "checkbox" : "radio"}
        name={name}
        value={value}
        checked={selected}
        onChange={() => onChange(value)}
      />
      <span className={cn(styles.marker, multiple ? styles.checkbox : styles.radio)}>
        {multiple ? Tick : <span className={styles.markerDot} />}
      </span>
      <span className={styles.text}>
        <span className={styles.label}>{label}</span>
        {hint && <span className={styles.hint}>{hint}</span>}
      </span>
    </label>
  );
}

OptionCard.propTypes = {
  label: PropTypes.node.isRequired,
  hint: PropTypes.node,
  selected: PropTypes.bool,
  onChange: PropTypes.func.isRequired,
  name: PropTypes.string,
  value: PropTypes.string.isRequired,
  multiple: PropTypes.bool,
  className: PropTypes.string,
};
