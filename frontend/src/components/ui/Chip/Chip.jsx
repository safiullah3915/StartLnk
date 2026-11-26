import React from "react";
import PropTypes from "prop-types";
import cn from "../../../utils/cn";
import styles from "./Chip.module.css";

const Cross = (
  <svg viewBox="0 0 12 12" fill="none" aria-hidden="true">
    <path d="M9 3L3 9M3 3l6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/**
 * Toggle pill for multi-select answers.
 *
 * Renders a real button with `aria-pressed`, so selection is announced to
 * screen readers instead of being conveyed by colour alone.
 */
export default function Chip({
  label,
  selected = false,
  onClick,
  removable = false,
  className,
}) {
  return (
    <button
      type="button"
      className={cn(styles.chip, selected && styles.selected, className)}
      onClick={onClick}
      aria-pressed={selected}
    >
      {label}
      {removable && <span className={styles.remove}>{Cross}</span>}
    </button>
  );
}

Chip.propTypes = {
  label: PropTypes.node.isRequired,
  selected: PropTypes.bool,
  onClick: PropTypes.func.isRequired,
  removable: PropTypes.bool,
  className: PropTypes.string,
};
