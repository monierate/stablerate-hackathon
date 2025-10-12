// place files you want to import through the `$lib` alias in this folder.

export function timeAgo(date: Date | string | number): string {
  const now = new Date();
  const past = new Date(date);
  const diff = (now.getTime() - past.getTime()) / 1000; // in seconds

  if (isNaN(diff)) return 'Invalid date';

  let result: string;

  if (diff < 5) result = 'just now';
  else if (diff < 60) result = `${Math.floor(diff)} seconds ago`;
  else if (diff < 120) result = 'a minute ago';
  else if (diff < 3600) result = `${Math.floor(diff / 60)} minutes ago`;
  else if (diff < 7200) result = 'an hour ago';
  else if (diff < 86400) result = `${Math.floor(diff / 3600)} hours ago`;
  else if (diff < 172800) result = 'yesterday';
  else if (diff < 2592000) result = `${Math.floor(diff / 86400)} days ago`;
  else if (diff < 5184000) result = 'a month ago';
  else if (diff < 31536000) result = `${Math.floor(diff / 2592000)} months ago`;
  else if (diff < 63072000) result = 'a year ago';
  else result = `${Math.floor(diff / 31536000)} years ago`;

  // Capitalize the first letter
  return result.charAt(0).toUpperCase() + result.slice(1);
}

/**
 * Format a number with thousands separators and optional decimal precision.
 * @param value - The numeric value to format
 * @param locale - The locale for formatting (default: 'en-US')
 * @param minimumFractionDigits - Minimum decimal places (default: 2)
 * @param maximumFractionDigits - Maximum decimal places (default: 2)
 * @returns Formatted number string (e.g. "1,234.56")
 */
export function formatNumber(
  value: number | string,
  locale: string = "en-US",
  minimumFractionDigits = 2,
  maximumFractionDigits = 2
): string {
  if (value == null || value === "") return "—";

  const num = Number(value);
  if (isNaN(num)) return String(value);

  return new Intl.NumberFormat(locale, {
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(num);
}

