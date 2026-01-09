import type { RequestEvent } from '@sveltejs/kit';

const COUNTRY_COOKIE = 'ucountry';

export function getUserCountryServer(event: RequestEvent): string | null {
  const { cookies, platform } = event;

  // 1. Cookie first
  const fromCookie = cookies.get(COUNTRY_COOKIE);
  if (fromCookie) return fromCookie;

  // 2. Cloudflare geolocation
  const country = platform?.cf?.country ?? null;

  // 3. Persist cookie
  if (country) {
    cookies.set(COUNTRY_COOKIE, country, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax'
    });
  }

  return country;
}
