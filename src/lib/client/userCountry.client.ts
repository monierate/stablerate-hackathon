import { getCookie, setCookie } from './cookie';

const COUNTRY_COOKIE = 'ucountry';

/**
 * Best-effort country detection on client.
 * Uses cookie → timezone → saves cookie.
 */
export function getUserCountryClient(): string | null {
  // 1. Cookie
  const fromCookie = getCookie(COUNTRY_COOKIE);
  if (fromCookie) return fromCookie;

  // 2. Timezone → country (heuristic)
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const map: Record<string, string> = {
    'Europe/Berlin': 'DE',
    'Europe/Paris': 'FR',
    'Europe/London': 'GB',
    'America/New_York': 'US',
    'America/Los_Angeles': 'US',
    'Asia/Tokyo': 'JP',
    'Africa/Lagos': 'NG',
    'Africa/Accra': 'GH',
    'Africa/Johannesburg': 'ZA',
    'Africa/Kenya': 'KE'
  };

  const country = map[tz];
  if (!country) return null;

  // 3. Save cookie
  setCookie(COUNTRY_COOKIE, country);

  return country;
}
