import { json } from "@sveltejs/kit";
import { apiRequest } from "$lib/services/api";

export async function GET({ url }) {
  const params = url.searchParams;
  const page = params.get("page") || "1";
  const limit = params.get("limit") || "10";

  const res = await apiRequest(
    `/currencies/get_all_currencies?page=${page}&limit=${limit}`
  );

  if (!res.success) {
    console.error(res.error);
    return json({ message: "Failed to fetch currencies" }, { status: 500 });
  }

  return json({ data: res.data }, { status: 200 });
}
