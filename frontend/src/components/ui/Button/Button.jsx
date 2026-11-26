import React, { forwardRef } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import cn from "../../../utils/cn";
import styles from "./Button.module.css";

/**
 * The one button in the system.
 *
 * Renders as <button> by default, as <Link> when given `to`, and as <a> when
 * given `href` — so a call to action keeps identical styling whether it
 * navigates, links out, or submits.
 *
 *   <Button variant="primary" to="/signup">Create account</Button>
 *   <Button variant="secondary" onClick={save} loading={saving}>Save changes</Button>
 */
const Button = forwardRef(function Button(
  {
    children,
    variant = "primary",
    size = "md",
    fullWidth = false,
    loading = false,
    disabled = false,
    iconLeft,
    iconRight,
    className,
    to,
    href,
    type = "button",
    ...rest
  },
  ref
) {
  const isDisabled = disabled || loading;

  const classes = cn(
    styles.button,
    styles[variant],
    styles[size],
    fullWidth && styles.fullWidth,
    loading && styles.loading,
    !children && styles.iconOnly,
    className
  );

  const content = (
    <>
      {loading && <span className={styles.spinner} aria-hidden="true" />}
      {iconLeft && (
        <span className={styles.icon} aria-hidden="true">
          {iconLeft}
        </span>
      )}
      {children}
      {iconRight && (
        <span className={styles.icon} aria-hidden="true">
          {iconRight}
        </span>
      )}
    </>
  );

  // Links can't be natively disabled, so a disabled link renders as a button
  // instead of an anchor that still navigates.
  if (to && !isDisabled) {
    return (
      <Link ref={ref} to={to} className={classes} {...rest}>
        {content}
      </Link>
    );
  }

  if (href && !isDisabled) {
    return (
      <a ref={ref} href={href} className={classes} {...rest}>
        {content}
      </a>
    );
  }

  return (
    <button
      ref={ref}
      type={type}
      className={classes}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      {...rest}
    >
      {content}
    </button>
  );
});

Button.propTypes = {
  children: PropTypes.node,
  variant: PropTypes.oneOf([
    "primary",
    "secondary",
    "ghost",
    "outline",
    "danger",
  ]),
  size: PropTypes.oneOf(["sm", "md", "lg"]),
  fullWidth: PropTypes.bool,
  loading: PropTypes.bool,
  disabled: PropTypes.bool,
  iconLeft: PropTypes.node,
  iconRight: PropTypes.node,
  className: PropTypes.string,
  to: PropTypes.string,
  href: PropTypes.string,
  type: PropTypes.string,
};

export default Button;
