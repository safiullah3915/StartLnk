import React, { useId } from "react";
import PropTypes from "prop-types";
import cn from "../../../utils/cn";
import styles from "./ChipInput.module.css";
import Button from "../Button/Button";

/**
 * Row for adding a custom answer alongside the suggested chips.
 *
 * Enter submits without submitting the surrounding form — the wizard's own
 * form would otherwise advance a step every time someone added a skill.
 */
export default function ChipInput({
  value,
  onChange,
  onAdd,
  placeholder,
  error,
  label = "Add",
}) {
  const id = useId();
  const errorId = error ? `${id}-error` : undefined;

  return (
    <>
      <div className={styles.row}>
        <input
          type="text"
          className={cn(styles.input, error && styles.invalid)}
          value={value}
          onChange={onChange}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onAdd();
            }
          }}
          placeholder={placeholder}
          aria-label={placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
        />
        <Button type="button" variant="secondary" size="sm" onClick={onAdd}>
          {label}
        </Button>
      </div>
      {error && (
        <span id={errorId} className={styles.error} role="alert">
          {error}
        </span>
      )}
    </>
  );
}

ChipInput.propTypes = {
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  onAdd: PropTypes.func.isRequired,
  placeholder: PropTypes.string,
  error: PropTypes.string,
  label: PropTypes.string,
};
