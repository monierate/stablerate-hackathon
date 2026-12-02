import { error } from '@sveltejs/kit';
import { post, posts } from '#lib/server/blog.ts';

export const prerender = false;

export async function load({ params }) {
	const p = post(params.slug);
	if (!p) error(404, 'Post not found');
	return { post: p, related: posts().filter((x) => x.slug !== p.slug).slice(0, 3) };
}
