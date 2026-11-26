/**
 * Joins class names, dropping anything falsy.
 *
 *   cn(styles.card, isActive && styles.active, className)
 *
 * Deliberately tiny — the alternative is `clsx`, and this app does not need
 * another dependency to concatenate strings.
 */
export default function cn(...parts) {
  return parts.filter(Boolean).join(" ");
}
