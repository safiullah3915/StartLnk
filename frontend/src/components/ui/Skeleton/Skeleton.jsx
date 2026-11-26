import React from "react";
import PropTypes from "prop-types";
import cn from "../../../utils/cn";
import styles from "./Skeleton.module.css";

/**
 * Loading placeholder. Prefer this over a centred spinner for content that has
 * a known shape — it keeps layout stable and avoids the jump when data lands.
 */
export default function Skeleton({
  variant = "text",
  width,
  height,
  className,
  style,
  ...rest
}) {
  return (
    <span
      className={cn(styles.skeleton, styles[variant], className)}
      style={{ width, height, ...style }}
      aria-hidden="true"
      {...rest}
    />
  );
}

Skeleton.propTypes = {
  variant: PropTypes.oneOf(["text", "title", "circle", "block"]),
  width: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  height: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  className: PropTypes.string,
  style: PropTypes.object,
};
