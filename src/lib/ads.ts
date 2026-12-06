import file from '#lib/data/ads.json';

export type SlotId =
	| 'sticky-header'
	| 'sponsored-link'
	| 'banner-home-top'
	| 'banner-home-bottom'
	| 'banner-converter-top'
	| 'banner-converter-bottom';

export interface Ad {
	slot: SlotId;
	brand: string;
	text: string; // headline, or link label for sponsored links
	sub?: string;
	cta?: string;
	href: string;
	image?: string;
	imageMobile?: string;
	start: string;
	end: string;
}

/** Where each slot appears, and its creative size. Used for previews and the Advertise page. */
export const SLOTS: Record<SlotId, { name: string; path: string; size: string }> = {
	'sticky-header': { name: 'Sticky header', path: '/', size: 'One line of text and a link, every page' },
	'sponsored-link': { name: 'Sponsored link', path: '/', size: 'Menu item in the header and footer, every page' },
	'banner-home-top': { name: 'Homepage, top', path: '/', size: '800 × 96 desktop · 358 × 64 mobile' },
	'banner-home-bottom': { name: 'Homepage, bottom', path: '/', size: '800 × 96 desktop · 358 × 64 mobile' },
	'banner-converter-top': { name: 'Converter page, top', path: '/converter', size: '970 × 90 desktop · 320 × 100 mobile' },
	'banner-converter-bottom': { name: 'Converter page, bottom', path: '/converter', size: '970 × 90 desktop · 320 × 100 mobile' }
};

/**
 * Whether empty homepage banner slots show an "Advertise here" box. Off for now
 * (hidden since 4 Dec 2026); booked ads and ?ad= previews still show.
 */
export const SHOW_HOUSE_ADS = false;

/**
 * Whether the Advertise page (/advertise) is open. Hidden since 6 Dec 2026: the page is a 404
 * and every link to it (footer, phone More menu, sitemap, ad preview bar) is left out.
 * The page and its form are kept; set this to true to bring them back.
 */
export const SHOW_ADVERTISE_PAGE = false;

export const isSlot = (s: string | null): s is SlotId => !!s && s in SLOTS;

/** A clearly fictional ad shown only in preview mode. */
export const SAMPLE: Omit<Ad, 'slot' | 'start' | 'end'> = {
	brand: 'Your Brand',
	text: 'Your message here: buy USDT with zero fees this week',
	sub: 'Reach people comparing stablecoin rates right before they trade.',
	cta: 'Learn more',
	href: SHOW_ADVERTISE_PAGE ? '/advertise' : '/'
};

export function activeAds(now = new Date()): Ad[] {
	const d = now.toISOString().slice(0, 10);
	return (file.ads as Ad[]).filter((a) => a.start <= d && d <= a.end);
}

/** The ad for a slot: the sample when previewing that slot, otherwise the booked one (if any). */
export function adFor(slot: SlotId, ads: Ad[], preview: SlotId | null): (Omit<Ad, 'start' | 'end'> & { sample: boolean }) | null {
	if (preview === slot) return { ...SAMPLE, slot, sample: true };
	const a = ads.find((x) => x.slot === slot);
	return a ? { ...a, sample: false } : null;
}
