/**
 * Advertising and listing prices, from Monierate's marketing pages
 * (marketing.monierate.com/adverts and /rate-listing, read 2 Dec 2026).
 * Update here when those prices change.
 */

export type AdOption = {
	id: string;
	group: 'Blog sponsorships' | 'Video sponsorship' | 'Ad units' | 'Display banners';
	name: string;
	description?: string;
	price: string; // as quoted
	monthly?: number | null; // 30-day price in USD, used for the estimate
	unit?: number | null; // one-off price in USD (per article / video)
	perClick?: boolean;
};

export const AD_OPTIONS: AdOption[] = [
	{ id: 'blog-tagged', group: 'Blog sponsorships', name: 'Tagged sponsored blog post', description: 'Published with a sponsorship tag visible to readers.', price: '$60 / article', unit: 60 },
	{ id: 'blog-standard', group: 'Blog sponsorships', name: 'Standard sponsored blog post', description: 'Published without a sponsorship tag. Full editorial control.', price: '$100 / article', unit: 100 },
	{ id: 'blog-premium', group: 'Blog sponsorships', name: 'Premium custom blog post', description: 'The Monierate team writes and publishes the content (no tag).', price: '$200 / article', unit: 200 },
	{ id: 'video', group: 'Video sponsorship', name: 'Video', description: 'The Monierate team researches, writes, shoots and produces the video, and publishes it on all social channels.', price: '$60', unit: 60 },
	{ id: 'video-article', group: 'Video sponsorship', name: 'Video + article', description: 'A produced video plus an article, both published on social channels and the website.', price: '$160', unit: 160 },
	{ id: 'sponsored-link', group: 'Ad units', name: 'Sponsored link', description: 'A dedicated link in the header or footer menu.', price: '$0.20 / click', perClick: true },
	{ id: 'sticky-header', group: 'Ad units', name: 'Sticky header', description: 'Text ad and link at the top of the page. Minimum 30 days.', price: '$10 / day · $300 / 30 days', monthly: 300 },
	{ id: 'banner-home-top', group: 'Display banners', name: 'Homepage, top', price: '$20 / day · $600 / 30 days', monthly: 600 },
	{ id: 'banner-home-bottom', group: 'Display banners', name: 'Homepage, bottom', price: '$5 / day · $150 / 30 days', monthly: 150 },
	{ id: 'banner-converter-top', group: 'Display banners', name: 'Converter page, top', price: '$10 / day · $300 / 30 days', monthly: 300 },
	{ id: 'banner-converter-bottom', group: 'Display banners', name: 'Converter page, bottom', price: '$10 / day · $300 / 30 days', monthly: 300 },
	{ id: 'banner-price-alert', group: 'Display banners', name: 'Price alert page', price: '$5 / day · $150 / 30 days', monthly: 150 },
	{ id: 'banner-ussd', group: 'Display banners', name: 'USSD pages', price: '$5 / day · $150 / 30 days', monthly: 150 }
];

export const AD_NOTES = {
	blog: 'We do not accept articles that do not meet our content guidelines.',
	guidelines: 'https://docs.google.com/document/d/1J7b82qhyQyGGKy85HRQc0Ovj7E1iwS_mnyRolvi07nQ/edit?usp=sharing',
	video: '20% off when you book 5 videos.',
	banners: 'Book for 3 or more months and get 30% off.'
};

// [name, website, logo on Monierate's icon CDN]
export const BRANDS = [
	['Bitnob', 'https://bitnob.com', 'png/bitnob.png'], ['Busha', 'https://busha.co', 'png/busha.png'], ['Cedar Money', 'https://cedar.money', 'png/cedarmoney.png'],
	['Spenda', 'https://spenda.co', 'png/spenda.png'], ['nSave', 'https://nsave.com', 'png/nsave.png'], ['HyperFX', 'https://hyperfx.finance', 'png/hyperfx.png'],
	['Textile', 'https://textilecredit.com', 'png/textile.png'], ['Cardtonic', 'https://cardtonic.com', 'png/cardtonic.png'], ['Breet', 'https://breet.io', 'png/breet.png'],
	['Nearpays', 'https://nearpays.com', 'png/nearpays.png'], ['Vban', 'https://vban.com', 'svg/vban.svg'], ['Mavapay', 'https://mavapay.co', 'svg/mavapay.svg']
].map(([name, url, icon]) => ({ name, url, icon: `https://monierate.com/icons/${icon}` }));

export const LISTING_PERKS = ['Listing announcements across channels', 'AI-optimised blog post for SEO', 'No recurring fees', 'Product breakdown video', 'Stablerate onboarding', 'Homepage banner ads'];

export type ListingPlan = { id: string; tagline: string; price: string; features: [string, boolean][]; popular?: boolean };

// [feature, included] — excluded features are shown struck through, as on Monierate's page.
export const LISTING_PLANS: ListingPlan[] = [
	{ id: 'RL0', tagline: 'List your rate only', price: '$200', features: [['Rate listing', true], ['Social announcements', true], ['No recurring fees', true], ['Blog post (1)', false], ['Product video (1)', false], ['Stablerate onboarding', false], ['30 days homepage banner', false]] },
	{ id: 'RL1', tagline: 'One-time fee + add-ons', price: '$500', features: [['Rate listing', true], ['Blog post (1)', true], ['Product video (1)', true], ['Social announcements', true], ['No recurring fees', true], ['Stablerate onboarding', true], ['30 days homepage banner', false]] },
	{ id: 'RL2', tagline: 'One-time fee + add-ons', price: '$1,000', popular: true, features: [['30 days homepage banner', true], ['Blog posts (3)', true], ['Product video (1)', true], ['Social announcements', true], ['No recurring fees', true], ['Stablerate onboarding', true]] }
];

export const SALES_EMAIL = 'hello@monierate.com';
