/**
 * Severity Colors
 * ───────────────
 * Shared mapping from disease severity level → theme color.
 * Used in HistoryScreen, ResultScreen, and anywhere else severity is displayed.
 */
import { theme } from './theme';

export const severityColors = {
  None: theme.colors.success,
  Low: theme.colors.success,
  Moderate: theme.colors.warning,
  High: theme.colors.danger,
  Critical: theme.colors.danger,
};

/**
 * Returns the accent color for a given severity string.
 * Falls back to theme.colors.textMuted for unknown values.
 */
export function getSeverityColor(severity) {
  return severityColors[severity] ?? theme.colors.textMuted;
}
