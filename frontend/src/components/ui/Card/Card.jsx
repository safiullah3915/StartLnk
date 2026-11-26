import React, { forwardRef } from "react";
import PropTypes from "prop-types";
import cn from "../../../utils/cn";
import styles from "./Card.module.css";

/**
 * Surface container. `as` lets the same visual be a <div>, an <article>, or a
 * <Link> wrapper without duplicating the styling.
 */
const Card = forwardRef(function Card(
  {
    children,
    as = "div",
    tone = "raised",
    padding = "md",
    interactive = false,
    className,
    ...rest
  },
  ref
) {
  const Component = as;

  return (
    <Component
      ref={ref}
      className={cn(
        styles.card,
        styles[tone],
        styles[`pad-${padding}`],
        interactive && styles.interactive,
        className
      )}
      {...rest}
    >
      {children}
    </Component>
  );
});

Card.propTypes = {
  children: PropTypes.node,
  as: PropTypes.elementType,
  tone: PropTypes.oneOf(["flat", "raised", "glass", "accent"]),
  padding: PropTypes.oneOf(["none", "sm", "md", "lg"]),
  interactive: PropTypes.bool,
  className: PropTypes.string,
};

export default Card;
