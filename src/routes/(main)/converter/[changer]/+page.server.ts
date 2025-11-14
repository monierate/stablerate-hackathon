import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = ({ params, url }) => {
  const changer = params.changer;

  const from = url.searchParams.get("from") || "USD";
  const to = url.searchParams.get("to") || "NGN";
  const amount = Number(url.searchParams.get("amount") || 1);

  const changerInfo = {
    name: changer,
    displayName: "Blockroll",
    logo: "/icons/blockroll.png",
    tagline: "Stablecoin-powered banking for African Freelancers",
    supportedPairs: ["USD → NGN", "USD → KES", "GBP → NGN"],

    rate: {
      base: 1478, // 1 USD = 1478 NGN
      inverse: 1 / 1478, // 1 NGN = 0.00067659 USD
      updatedAt: "2025-01-01 12:00 GMT",
    },

    fees: {
      fixed: 1.99,
      percentage: 0.015,
      estimatedDelivery: "Instant to 10 minutes",
    },
  };

  return {
    changer,
    from,
    to,
    amount,
    changerInfo,
  };
};
