import { marked } from 'marked';
import type { Post, PostFull } from '#lib/types.ts';

/**
 * Blog posts are Markdown files in src/content/blog/<slug>.md with a front-matter
 * block:
 *
 * ---
 * title: How to read buy and sell rates
 * description: One sentence for listings and search results.
 * date: 2026-12-02
 * category: Guides
 * author: Stablerate Desk
 * cover: /blog/how-to-read-rates.jpg   (optional, put the file in static/blog/)
 * coverAlt: Alt text for the cover      (optional, defaults to the title)
 * featured: true                       (optional)
 * summary: One or two sentences for the "In short" box at the top (optional)
 * updated: 2026-12-07                 (optional, when the post was last revised)
 * ---
 *
 * A section headed "## Frequently asked questions", with each question as a ###
 * heading and its answer below, is also sent to search engines as FAQ
 * structured data. Keep live figures out of those answers.
 */

// Markdown to plain text, for structured data.
const plain = (md: string) =>
	md
		.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
		.replace(/[*_`]/g, '')
		.replace(/\s+/g, ' ')
		.trim();

function faqOf(body: string) {
	const sec = body.match(/^## Frequently asked questions[ \t]*\r?\n([\s\S]*?)(?=^## |(?![\s\S]))/im);
	if (!sec) return [];
	return sec[1]
		.split(/^### /m)
		.slice(1)
		.map((chunk) => {
			const [q, ...rest] = chunk.split(/\r?\n/);
			return { q: plain(q), a: plain(rest.join('\n')) };
		})
		.filter((f) => f.q && f.a);
}

const files = import.meta.glob('/src/content/blog/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

function parse(path: string, raw: string): PostFull {
	const slug = path.split('/').pop()!.replace(/\.md$/, '');
	const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
	const meta: Record<string, string> = {};
	if (m) {
		for (const line of m[1].split(/\r?\n/)) {
			const i = line.indexOf(':');
			if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, '');
		}
	}
	const body = m ? m[2] : raw;
	const toc: { id: string; text: string }[] = [];
	const used = new Set<string>();
	const html = (marked.parse(body, { async: false }) as string).replace(/<h2>([\s\S]*?)<\/h2>/g, (_, inner: string) => {
		const text = inner.replace(/<[^>]+>/g, '').trim();
		let id = text.toLowerCase().replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
		while (used.has(id)) id += '-';
		used.add(id);
		toc.push({ id, text });
		return `<h2 id="${id}">${inner}</h2>`;
	});
	const words = body.split(/\s+/).filter(Boolean).length;
	return {
		slug,
		title: meta.title ?? slug,
		description: meta.description ?? '',
		date: meta.date ?? '1970-01-01',
		category: meta.category ?? 'News',
		author: meta.author ?? 'Stablerate Desk',
		cover: meta.cover || null,
		coverAlt: meta.coverAlt || meta.title || slug,
		featured: meta.featured === 'true',
		summary: meta.summary || null,
		updated: meta.updated || null,
		readingMinutes: Math.max(1, Math.round(words / 220)),
		html,
		toc,
		faq: faqOf(body)
	};
}

const all: PostFull[] = Object.entries(files)
	.map(([p, raw]) => parse(p, raw))
	.sort((a, b) => b.date.localeCompare(a.date));

const strip = ({ html: _h, toc: _t, faq: _f, ...p }: PostFull): Post => p;

export const posts = (): Post[] => all.map(strip);
export const post = (slug: string): PostFull | null => all.find((p) => p.slug === slug) ?? null;
export const categories = () => [...new Set(all.map((p) => p.category))].sort();
