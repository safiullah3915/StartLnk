import React from "react";
import PropTypes from "prop-types";
import cn from "../../../utils/cn";
import styles from "./Badge.module.css";

/**
 * Small status pill. `tone` is semantic, not decorative:
 * electric = action-related, signal = state or progress, success/warning/
 * danger = outcome.
 */
export default function Badge({
  children,
  tone = "neutral",
  dot = false,
  className,
  ...rest
}) {
  return (
    <span className={cn(styles.badge, styles[tone], className)} {...rest}>
      {dot && <span className={styles.dot} aria-hidden="true" />}
      {children}
    </span>
  );
}

Badge.propTypes = {
  children: PropTypes.node,
  tone: PropTypes.oneOf([
    "neutral",
    "electric",
    "signal",
    "success",
    "warning",
    "danger",
  ]),
  dot: PropTypes.bool,
  className: PropTypes.string,
};
