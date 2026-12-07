// The header currency picker switches some pages in place (homepage, market
// pages) instead of reloading them. Such a page registers how to do it with
// `switchCurrencyHere`; on other pages the picker reloads the page's data.
//
// After an in-place switch the layout's own data (from the server's first
// load) still names the old currency, so the header reads `siteCurrency`
// first. The next navigation loads fresh layout data and clears it.

export type CurrencySwitch = {
	/** Shows the page in `code`. Resolves once the new numbers are on screen. */
	pick: (code: string) => Promise<void>;
	/** Starts loading `code` ahead of a likely pick (hover in the dropdown). */
	preload?: (code: string) => void;
};

let handler: CurrencySwitch | null = null;

/** Registers this page's in-place switch. Call in an $effect; it returns the cleanup. */
export function switchCurrencyHere(s: CurrencySwitch) {
	handler = s;
	return () => {
		if (handler === s) handler = null;
	};
}

export function currencySwitch() {
	return handler;
}

let local = $state<string | null>(null);
let exchanges = $state<number | null | undefined>(undefined);

export const siteCurrency = {
	/** The currency picked in place, or null when the layout data is current. */
	get local() {
		return local;
	},
	/** Exchanges quoting the pair on screen after an in-place switch (undefined: use the layout's). */
	get exchanges() {
		return exchanges;
	},
	set(code: string, count?: number | null) {
		local = code;
		exchanges = count;
	},
	clear() {
		local = null;
		exchanges = undefined;
	}
};
