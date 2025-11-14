import { json } from "@sveltejs/kit";
import { apiRequest } from "$lib/services/api";

export async function GET({ url }) {
  const params = url.searchParams;
  const code = params.get("code");

  if (!code) {
    return json({ message: "Missing 'code' parameter" }, { status: 400 });
  }

  const res = await apiRequest(`/changers/get_changer?code=${code}`);

  if (!res.success) {
    console.error(res.error);
    return json({ message: "Failed to fetch changer" }, { status: 500 });
  }

  return json({ data: res.data }, { status: 200 });
}
