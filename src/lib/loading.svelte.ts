// Work that reloads the page's data without a page navigation (a currency
// switch runs refreshAll, which SvelteKit's `navigating` doesn't report).
// While any is running the layout shows the top loading bar and fades the
// page content, so a click never looks like it did nothing.
let pending = $state(0);

export const loading = {
	get busy() {
		return pending > 0;
	}
};

/** Marks the page as loading until `work` settles. */
export async function track<T>(work: Promise<T>): Promise<T> {
	pending++;
	try {
		return await work;
	} finally {
		pending--;
	}
}
