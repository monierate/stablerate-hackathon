import { json } from "@sveltejs/kit";
import { apiRequest } from "$lib/services/api";

export async function GET({ url }) {
  const params = url.searchParams;
  const base = params.get("base");
  const quote = params.get("quote") || "1";

  if (!base || !quote) {
    return json(
      { message: "Missing base or quote parameter" },
      { status: 400 }
    );
  }

  const res = await apiRequest(
    `/currencies/get_markets?base=${base}&quote=${quote}`
  );

  if (!res.success) {
    console.error(res.error);
    return json({ message: "Failed to fetch market data" }, { status: 500 });
  }

  return json({ data: res.data }, { status: 200 });
}
