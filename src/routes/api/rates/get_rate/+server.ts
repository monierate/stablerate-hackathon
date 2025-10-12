import { json } from "@sveltejs/kit";
import { apiRequest } from "$lib/services/api";

export async function GET({ url }) {
  const params = url.searchParams;
  const pair = params.get("pair");

  if (!pair) {
    return json({ message: "Missing pair parameter" }, { status: 400 });
  }

  const res = await apiRequest(
    `/rates/get_rate?pair=${pair}`
  );

  if (!res.success) {
    console.error(res.error);
    return json({ message: "Failed to fetch pair" }, { status: 500 });
  }

  return json({ data: res.data }, { status: 200 });
}
