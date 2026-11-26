import React from "react";
import PropTypes from "prop-types";
import cn from "../../../utils/cn";
import styles from "./Section.module.css";

/** Owns vertical rhythm between page bands. */
export default function Section({
  children,
  spacing = "default",
  divided = false,
  as = "section",
  className,
  ...rest
}) {
  const Component = as;

  return (
    <Component
      className={cn(
        styles.section,
        spacing !== "default" && styles[spacing],
        divided && styles.divided,
        className
      )}
      {...rest}
    >
      {children}
    </Component>
  );
}

Section.propTypes = {
  children: PropTypes.node,
  spacing: PropTypes.oneOf(["tight", "default", "loose"]),
  divided: PropTypes.bool,
  as: PropTypes.elementType,
  className: PropTypes.string,
};
