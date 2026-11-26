import React from "react";
import PropTypes from "prop-types";
import cn from "../../../utils/cn";
import styles from "./Container.module.css";

/** Centres content and owns the page gutter. */
export default function Container({
  children,
  size = "default",
  as = "div",
  className,
  ...rest
}) {
  const Component = as;

  return (
    <Component
      className={cn(styles.container, styles[size], className)}
      {...rest}
    >
      {children}
    </Component>
  );
}

Container.propTypes = {
  children: PropTypes.node,
  size: PropTypes.oneOf(["narrow", "default", "wide", "full"]),
  as: PropTypes.elementType,
  className: PropTypes.string,
};
