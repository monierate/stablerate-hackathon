import { page } from '$app/stores';
import { get } from 'svelte/store';
import { goto } from '$app/navigation';

/**
 * Get a query param using $page
 */
export function getQueryParam(key: string): string | null {
	const url = get(page).url;
	return url.searchParams.get(key);
}

/**
 * Set/update a query param using $page + goto
 */
export function setQueryParam(key: string, value: string) {
	const current = new URL(get(page).url);
	current.searchParams.set(key, value);

	return goto(current.toString(), { replaceState: true, noScroll: true, keepFocus: true });
}
