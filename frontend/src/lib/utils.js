import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE_BYTES } from "../constants";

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

/**
 * Returns a local YYYY-MM-DD key for grouping messages by calendar day.
 * @param {string | number | Date} date Timestamp value.
 * @returns {string} Local calendar key or empty string if invalid.
 */
export function getDateKey(date) {
  if (!date) return "";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Formats a calendar date divider label ("Today", "Yesterday", or full date).
 * @param {string | number | Date} date Timestamp value.
 * @returns {string} Display label for chat day separators.
 */
export function formatMessageDateLabel(date) {
  if (!date) return "";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";

  const now = new Date();
  const targetKey = getDateKey(parsed);
  if (targetKey === getDateKey(now)) return "Today";

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (targetKey === getDateKey(yesterday)) return "Yesterday";

  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: parsed.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

/**
 * Validates that a selected image file matches allowed MIME types and size limits.
 * @param {File | null | undefined} file Candidate image file.
 * @returns {{ valid: boolean, error?: string }} Validation result object.
 */
export function validateImageFile(file) {
  if (!file) {
    return { valid: false, error: "No image file selected" };
  }
  if (!ALLOWED_IMAGE_TYPES.has(file.type?.toLowerCase())) {
    return { valid: false, error: "Please select a PNG, JPEG, WebP, or GIF image" };
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return { valid: false, error: "Image size must be less than 5MB" };
  }
  return { valid: true };
}
