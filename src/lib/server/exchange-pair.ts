import { board, invertHistory, providerHistory, referenceHistory, type exchange } from './data.ts';

type Rate = NonNullable<Awaited<ReturnType<typeof exchange>>>['rates'][number];

/**
 * The analytics for one pair on an exchange: today's board, a year of the
 * exchange's daily history and the official rate. A full year is loaded so the
 * page's range buttons (7D to 1Y) only slice it and need nothing new.
 */
export async function pairView(code: string, pair: { coin: string; local: string; rate: Rate }) {
	const days = 365;
	const [b, history, official] = await Promise.all([
		board(pair.coin, pair.local),
		// A flipped pair (USDT/EUR from EURUSDT) has its history under the original pair.
		pair.rate.invertedFrom ? providerHistory(code, pair.rate.invertedFrom, days).then(invertHistory) : providerHistory(code, (pair.coin + pair.local).toLowerCase(), days),
		referenceHistory(pair.local, days)
	]);
	return { chosen: pair, board: b, history, official };
}
export type PairView = Awaited<ReturnType<typeof pairView>>;
