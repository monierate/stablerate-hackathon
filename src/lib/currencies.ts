/**
 * Local currencies we can show. Which ones actually appear is decided at runtime
 * by Monierate's /rates/markets.json; this table only supplies display details.
 */
export interface LocalCurrency {
	code: string;
	name: string;
	symbol: string;
	country: string;
	flag: string;
	region: 'Africa' | 'Europe' | 'Asia' | 'Middle East' | 'Latin America' | 'North America';
}

export const CURRENCIES: Record<string, LocalCurrency> = {
	NGN: { code: 'NGN', name: 'Nigerian naira', symbol: '₦', country: 'Nigeria', flag: '🇳🇬', region: 'Africa' },
	GHS: { code: 'GHS', name: 'Ghanaian cedi', symbol: 'GH₵', country: 'Ghana', flag: '🇬🇭', region: 'Africa' },
	KES: { code: 'KES', name: 'Kenyan shilling', symbol: 'KSh', country: 'Kenya', flag: '🇰🇪', region: 'Africa' },
	TZS: { code: 'TZS', name: 'Tanzanian shilling', symbol: 'TSh', country: 'Tanzania', flag: '🇹🇿', region: 'Africa' },
	UGX: { code: 'UGX', name: 'Ugandan shilling', symbol: 'USh', country: 'Uganda', flag: '🇺🇬', region: 'Africa' },
	ZAR: { code: 'ZAR', name: 'South African rand', symbol: 'R', country: 'South Africa', flag: '🇿🇦', region: 'Africa' },
	XAF: { code: 'XAF', name: 'Central African CFA franc', symbol: 'FCFA', country: 'Central Africa (CFA)', flag: '🇨🇲', region: 'Africa' },
	XOF: { code: 'XOF', name: 'West African CFA franc', symbol: 'CFA', country: 'West Africa (CFA)', flag: '🇸🇳', region: 'Africa' },
	EGP: { code: 'EGP', name: 'Egyptian pound', symbol: 'E£', country: 'Egypt', flag: '🇪🇬', region: 'Africa' },
	MAD: { code: 'MAD', name: 'Moroccan dirham', symbol: 'DH', country: 'Morocco', flag: '🇲🇦', region: 'Africa' },
	EUR: { code: 'EUR', name: 'Euro', symbol: '€', country: 'Eurozone', flag: '🇪🇺', region: 'Europe' },
	GBP: { code: 'GBP', name: 'British pound', symbol: '£', country: 'United Kingdom', flag: '🇬🇧', region: 'Europe' },
	TRY: { code: 'TRY', name: 'Turkish lira', symbol: '₺', country: 'Türkiye', flag: '🇹🇷', region: 'Europe' },
	CNY: { code: 'CNY', name: 'Chinese yuan', symbol: '¥', country: 'China', flag: '🇨🇳', region: 'Asia' },
	INR: { code: 'INR', name: 'Indian rupee', symbol: '₹', country: 'India', flag: '🇮🇳', region: 'Asia' },
	PHP: { code: 'PHP', name: 'Philippine peso', symbol: '₱', country: 'Philippines', flag: '🇵🇭', region: 'Asia' },
	PKR: { code: 'PKR', name: 'Pakistani rupee', symbol: 'Rs', country: 'Pakistan', flag: '🇵🇰', region: 'Asia' },
	AED: { code: 'AED', name: 'UAE dirham', symbol: 'AED', country: 'United Arab Emirates', flag: '🇦🇪', region: 'Middle East' },
	SAR: { code: 'SAR', name: 'Saudi riyal', symbol: 'SAR', country: 'Saudi Arabia', flag: '🇸🇦', region: 'Middle East' },
	BRL: { code: 'BRL', name: 'Brazilian real', symbol: 'R$', country: 'Brazil', flag: '🇧🇷', region: 'Latin America' },
	ARS: { code: 'ARS', name: 'Argentine peso', symbol: 'AR$', country: 'Argentina', flag: '🇦🇷', region: 'Latin America' },
	MXN: { code: 'MXN', name: 'Mexican peso', symbol: 'MX$', country: 'Mexico', flag: '🇲🇽', region: 'Latin America' },
	CAD: { code: 'CAD', name: 'Canadian dollar', symbol: 'CA$', country: 'Canada', flag: '🇨🇦', region: 'North America' }
};

export const DEFAULT_CURRENCY = 'NGN';
export const DEFAULT_COIN = 'USDT';

export function currencyMeta(code: string): LocalCurrency {
	return (
		CURRENCIES[code.toUpperCase()] ?? {
			code: code.toUpperCase(),
			name: code.toUpperCase(),
			symbol: code.toUpperCase() + ' ',
			country: code.toUpperCase(),
			flag: '🏳️',
			region: 'Africa'
		}
	);
}

/** "Nigerian Naira": currency names in title case, as the converter shows them. */
export const currencyTitle = (code: string) => currencyMeta(code).name.replace(/\b\w/g, (c) => c.toUpperCase());

/**
 * Round flag for a currency: /flags/<country>.svg (circle-flags, MIT, copied
 * into static/flags), taken from the flag emoji above. USD uses the US flag.
 */
export function flagUrl(code: string): string | null {
	if (code.toUpperCase() === 'USD') return '/flags/us.svg';
	const flag = CURRENCIES[code.toUpperCase()]?.flag;
	if (!flag) return null;
	const cc = [...flag].map((c) => String.fromCharCode(c.codePointAt(0)! - 0x1f1e6 + 97)).join('');
	return `/flags/${cc}.svg`;
}
