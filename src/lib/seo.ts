// Search engine basics shared by every page (see Seo.svelte).
export const SITE = 'https://stablerate.co';
export const SITE_NAME = 'Stablerate';

/** An absolute URL on the production site, whatever host is serving the page. */
export const abs = (path: string) => (/^https?:\/\//.test(path) ? path : SITE + (path.startsWith('/') ? path : '/' + path));

/** A canonical address: the path plus only the query keys that change what the page is about. */
export function canonical(path: string, query: Record<string, string | null | undefined> = {}) {
	const q = Object.entries(query).filter(([, v]) => v);
	return abs(path) + (q.length ? '?' + new URLSearchParams(q as [string, string][]).toString() : '');
}

/** JSON-LD as a <script> tag, safe to place in the page head. */
export const ldScript = (data: unknown) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

/** schema.org FAQPage from a page's questions and answers. */
export const faqLd = (items: { q: string; a: string }[]) => ({
	'@context': 'https://schema.org',
	'@type': 'FAQPage',
	mainEntity: items.map((i) => ({ '@type': 'Question', name: i.q, acceptedAnswer: { '@type': 'Answer', text: i.a } }))
});

export const ORGANIZATION = {
	'@context': 'https://schema.org',
	'@type': 'Organization',
	name: SITE_NAME,
	url: SITE,
	logo: abs('/android-chrome-512x512.png'),
	email: 'hello@stablerate.co'
};
