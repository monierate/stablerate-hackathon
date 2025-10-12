import { json } from "@sveltejs/kit";
import { apiRequest } from "$lib/services/api";

export async function GET({ url }) {
  const params = url.searchParams;
  const code = params.get("code") || "usdt-ngn";

  console.log("Fetching pair for code:", code);
  const res = await apiRequest(
    `/pairs/get_pair?code=${code}`
  );

  if (!res.success) {
    console.error(res.error);
    return json({ message: "Failed to fetch pair" }, { status: 500 });
  }

  return json({ data: res.data }, { status: 200 });
}
