import React, { useEffect, useState } from "react";
import PropTypes from "prop-types";
import cn from "../../../utils/cn";
import styles from "./Avatar.module.css";

function initialsFrom(name) {
  if (!name) return "?";
  const words = String(name).trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].charAt(0);
  return words[0].charAt(0) + words[words.length - 1].charAt(0);
}

/**
 * Profile image with an initials fallback. Falls back automatically when the
 * image 404s, which the old navbar handled with a one-off error flag.
 */
export default function Avatar({
  src,
  name,
  size = "md",
  ring = false,
  className,
  ...rest
}) {
  const [failed, setFailed] = useState(false);

  // A new src deserves a fresh attempt, otherwise one broken URL permanently
  // suppresses every later image for this element.
  useEffect(() => {
    setFailed(false);
  }, [src]);

  const inner = (
    <span
      className={cn(styles.avatar, styles[size], className)}
      aria-hidden={ring ? "true" : undefined}
      {...rest}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={name ? `${name}` : ""}
          className={styles.image}
          onError={() => setFailed(true)}
          loading="lazy"
          decoding="async"
        />
      ) : (
        initialsFrom(name)
      )}
    </span>
  );

  if (!ring) return inner;

  return (
    <span className={styles.ring} role="img" aria-label={name || "Profile"}>
      {inner}
    </span>
  );
}

Avatar.propTypes = {
  src: PropTypes.string,
  name: PropTypes.string,
  size: PropTypes.oneOf(["xs", "sm", "md", "lg", "xl"]),
  ring: PropTypes.bool,
  className: PropTypes.string,
};
