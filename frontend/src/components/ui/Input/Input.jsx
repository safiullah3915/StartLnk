import React, { forwardRef, useId } from "react";
import PropTypes from "prop-types";
import cn from "../../../utils/cn";
import styles from "./Input.module.css";

/**
 * Labelled text input. The label, hint and error are wired to the control
 * with real ids so screen readers announce them — the previous auth forms
 * used bare placeholders, which leaves the field unlabelled.
 *
 * `affix` is a slot on the right for things like a password show/hide toggle.
 */
const Input = forwardRef(function Input(
  {
    label,
    hint,
    error,
    optional = false,
    iconLeft,
    affix,
    multiline = false,
    className,
    id,
    ...rest
  },
  ref
) {
  const autoId = useId();
  const inputId = id || `sl-input-${autoId}`;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const Control = multiline ? "textarea" : "input";

  return (
    <div
      className={cn(
        styles.field,
        iconLeft && styles.hasIconLeft,
        affix && styles.hasAffix,
        error && styles.invalid,
        className
      )}
    >
      {label && (
        <label className={styles.label} htmlFor={inputId}>
          {label}
          {optional && <span className={styles.optional}>optional</span>}
        </label>
      )}

      <div className={styles.wrap}>
        {iconLeft && (
          <span className={styles.iconLeft} aria-hidden="true">
            {iconLeft}
          </span>
        )}

        <Control
          ref={ref}
          id={inputId}
          className={cn(styles.input, multiline && styles.textarea)}
          aria-invalid={error ? true : undefined}
          aria-describedby={cn(errorId, hintId) || undefined}
          {...rest}
        />

        {affix && <span className={styles.affix}>{affix}</span>}
      </div>

      {error ? (
        <span id={errorId} className={styles.error} role="alert">
          {error}
        </span>
      ) : (
        hint && (
          <span id={hintId} className={styles.message}>
            {hint}
          </span>
        )
      )}
    </div>
  );
});

Input.propTypes = {
  label: PropTypes.node,
  hint: PropTypes.node,
  error: PropTypes.node,
  optional: PropTypes.bool,
  iconLeft: PropTypes.node,
  affix: PropTypes.node,
  multiline: PropTypes.bool,
  className: PropTypes.string,
  id: PropTypes.string,
};

export default Input;
