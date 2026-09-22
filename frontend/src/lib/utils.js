/**
 * Formats a timestamp into 24-hour HH:mm notation for chat bubbles.
 * @param {string | number | Date} date Timestamp value.
 * @returns {string} Formatted time string or empty string for invalid input.
 */
export function formatMessageTime(date) {
  if (!date) return "";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/**
 * Formats a full human-readable date and time string for hover tooltips.
 * @param {string | number | Date} date Timestamp value.
 * @returns {string} Localized date-time string.
 */
export function formatFullTimestamp(date) {
  if (!date) return "";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
