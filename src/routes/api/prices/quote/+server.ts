import { json } from "@sveltejs/kit";
import { apiRequest } from "$lib/services/api";

export async function POST({ request }) {
  const data = await request.json();
  const { from, to, amount } = data;

  if (!from || !to || !amount) {
    return json({ message: "Missing parameters" }, { status: 400 });
  }

  const res = await apiRequest(`/prices/quote`, {
    method: "POST",
    body: {
      from,
      to,
      amount,
    },
  });

  if (!res.success) {
    console.error(res.error);
    return json({ message: "Failed to get quote" }, { status: 500 });
  }

  return json({ data: res.data }, { status: 200 });
}
