import type { RequestEvent } from '@sveltejs/kit';
import geoip from 'geoip-lite';

const COUNTRY_COOKIE = 'ucountry';

function getClientIP(event: RequestEvent): string | null {
  const forwarded = event.request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();

  return event.request.headers.get('x-real-ip');
}

export function getUserCountryServer(event: RequestEvent): string | null {
  const { cookies } = event;

  // 1. Cookie first
  const fromCookie = cookies.get(COUNTRY_COOKIE);
  if (fromCookie) return fromCookie;

  // 2. IP lookup
  const ip = getClientIP(event);
  if (!ip) return null;

  const geo = geoip.lookup(ip);
  const country = geo?.country ?? null;

  // 3. Persist cookie
  if (country) {
    cookies.set(COUNTRY_COOKIE, country, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365, // 1 year
      sameSite: 'lax'
    });
  }

  return country;
}
