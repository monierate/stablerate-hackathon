// Railway health check. Doesn't touch upstream APIs, so it never costs anything.
export const GET = () => new Response('ok', { headers: { 'cache-control': 'no-store' } });
