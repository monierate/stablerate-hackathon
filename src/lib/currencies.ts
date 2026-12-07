import { coinName, displayCoin } from './coins.ts';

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
	region: 'Africa' | 'Europe' | 'Asia' | 'Middle East' | 'Latin America' | 'North America' | 'Oceania';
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
	CAD: { code: 'CAD', name: 'Canadian dollar', symbol: 'CA$', country: 'Canada', flag: '🇨🇦', region: 'North America' },
	// Also offered by the converter (every currency in Monierate's market rates).
	USD: { code: 'USD', name: 'US dollar', symbol: '$', country: 'United States', flag: '🇺🇸', region: 'North America' },
	CLP: { code: 'CLP', name: 'Chilean peso', symbol: 'CLP$', country: 'Chile', flag: '🇨🇱', region: 'Latin America' },
	COP: { code: 'COP', name: 'Colombian peso', symbol: 'COL$', country: 'Colombia', flag: '🇨🇴', region: 'Latin America' },
	CHF: { code: 'CHF', name: 'Swiss franc', symbol: 'CHF', country: 'Switzerland', flag: '🇨🇭', region: 'Europe' },
	CZK: { code: 'CZK', name: 'Czech koruna', symbol: 'Kč', country: 'Czechia', flag: '🇨🇿', region: 'Europe' },
	DKK: { code: 'DKK', name: 'Danish krone', symbol: 'kr', country: 'Denmark', flag: '🇩🇰', region: 'Europe' },
	HUF: { code: 'HUF', name: 'Hungarian forint', symbol: 'Ft', country: 'Hungary', flag: '🇭🇺', region: 'Europe' },
	NOK: { code: 'NOK', name: 'Norwegian krone', symbol: 'kr', country: 'Norway', flag: '🇳🇴', region: 'Europe' },
	PLN: { code: 'PLN', name: 'Polish złoty', symbol: 'zł', country: 'Poland', flag: '🇵🇱', region: 'Europe' },
	RUB: { code: 'RUB', name: 'Russian ruble', symbol: '₽', country: 'Russia', flag: '🇷🇺', region: 'Europe' },
	SEK: { code: 'SEK', name: 'Swedish krona', symbol: 'kr', country: 'Sweden', flag: '🇸🇪', region: 'Europe' },
	UAH: { code: 'UAH', name: 'Ukrainian hryvnia', symbol: '₴', country: 'Ukraine', flag: '🇺🇦', region: 'Europe' },
	BHD: { code: 'BHD', name: 'Bahraini dinar', symbol: 'BHD', country: 'Bahrain', flag: '🇧🇭', region: 'Middle East' },
	ILS: { code: 'ILS', name: 'Israeli new shekel', symbol: '₪', country: 'Israel', flag: '🇮🇱', region: 'Middle East' },
	JOD: { code: 'JOD', name: 'Jordanian dinar', symbol: 'JOD', country: 'Jordan', flag: '🇯🇴', region: 'Middle East' },
	KWD: { code: 'KWD', name: 'Kuwaiti dinar', symbol: 'KWD', country: 'Kuwait', flag: '🇰🇼', region: 'Middle East' },
	OMR: { code: 'OMR', name: 'Omani rial', symbol: 'OMR', country: 'Oman', flag: '🇴🇲', region: 'Middle East' },
	QAR: { code: 'QAR', name: 'Qatari riyal', symbol: 'QAR', country: 'Qatar', flag: '🇶🇦', region: 'Middle East' },
	BDT: { code: 'BDT', name: 'Bangladeshi taka', symbol: '৳', country: 'Bangladesh', flag: '🇧🇩', region: 'Asia' },
	HKD: { code: 'HKD', name: 'Hong Kong dollar', symbol: 'HK$', country: 'Hong Kong', flag: '🇭🇰', region: 'Asia' },
	IDR: { code: 'IDR', name: 'Indonesian rupiah', symbol: 'Rp', country: 'Indonesia', flag: '🇮🇩', region: 'Asia' },
	JPY: { code: 'JPY', name: 'Japanese yen', symbol: '¥', country: 'Japan', flag: '🇯🇵', region: 'Asia' },
	KRW: { code: 'KRW', name: 'South Korean won', symbol: '₩', country: 'South Korea', flag: '🇰🇷', region: 'Asia' },
	LKR: { code: 'LKR', name: 'Sri Lankan rupee', symbol: 'LKR', country: 'Sri Lanka', flag: '🇱🇰', region: 'Asia' },
	MYR: { code: 'MYR', name: 'Malaysian ringgit', symbol: 'RM', country: 'Malaysia', flag: '🇲🇾', region: 'Asia' },
	SGD: { code: 'SGD', name: 'Singapore dollar', symbol: 'S$', country: 'Singapore', flag: '🇸🇬', region: 'Asia' },
	THB: { code: 'THB', name: 'Thai baht', symbol: '฿', country: 'Thailand', flag: '🇹🇭', region: 'Asia' },
	TWD: { code: 'TWD', name: 'New Taiwan dollar', symbol: 'NT$', country: 'Taiwan', flag: '🇹🇼', region: 'Asia' },
	VND: { code: 'VND', name: 'Vietnamese dong', symbol: '₫', country: 'Vietnam', flag: '🇻🇳', region: 'Asia' },
	AUD: { code: 'AUD', name: 'Australian dollar', symbol: 'A$', country: 'Australia', flag: '🇦🇺', region: 'Oceania' },
	NZD: { code: 'NZD', name: 'New Zealand dollar', symbol: 'NZ$', country: 'New Zealand', flag: '🇳🇿', region: 'Oceania' }
};

export const DEFAULT_CURRENCY = 'NGN';
export const DEFAULT_COIN = 'USDT';

export function currencyMeta(code: string): LocalCurrency {
	return (
		CURRENCIES[code.toUpperCase()] ?? {
			code: code.toUpperCase(),
			name: code.toUpperCase(),
			symbol: displayCoin(code) + ' ', // cNGN 1,592.43 (a coin priced as a currency)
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

// ---------- any currency the converter offers (stablecoins and crypto too) ----------

/** The crypto the converter offers: Monierate prices BTC, CoinGecko prices all of them. */
export const CRYPTO: Record<string, { name: string; coingeckoId: string }> = {
	BTC: { name: 'Bitcoin', coingeckoId: 'bitcoin' },
	ETH: { name: 'Ethereum', coingeckoId: 'ethereum' },
	BNB: { name: 'BNB', coingeckoId: 'binancecoin' },
	SOL: { name: 'Solana', coingeckoId: 'solana' },
	XRP: { name: 'XRP', coingeckoId: 'ripple' },
	TRX: { name: 'TRON', coingeckoId: 'tron' },
	TON: { name: 'Toncoin', coingeckoId: 'the-open-network' },
	DOGE: { name: 'Dogecoin', coingeckoId: 'dogecoin' }
};
export const isCrypto = (code: string) => !!CRYPTO[code.toUpperCase()];
export const isFiat = (code: string) => !!CURRENCIES[code.toUpperCase()];

/** Short label: USDT, cNGN, NGN, BTC. */
export const currencyLabel = (code: string) => (isFiat(code) ? code.toUpperCase() : displayCoin(code));

/** Full name: Tether USD, Nigerian Naira, Bitcoin. */
export const currencyName = (code: string) => {
	const c = code.toUpperCase();
	if (isFiat(c)) return currencyTitle(c);
	if (CRYPTO[c]) return CRYPTO[c].name;
	const n = coinName(c);
	return n === c ? c : n;
};

