import { json } from "@sveltejs/kit";
import { apiRequest } from "$lib/services/api";

export async function GET({ url }) {
  const params = url.searchParams;
  const pair = params.get("pair");
  const page = params.get("page") || "1";
  const interval = params.get("interval") || "daily";
  const startDate = params.get("start_date") || null;
  const endDate = params.get("end_date") || null;
  const changer = params.get("changer") || null;

  if (!pair) {
    return json({ message: "Missing pair parameter" }, { status: 400 });
  }

  // console.log("start date:", startDate);
  // console.log("end date:", endDate);
  // console.log("interval:", interval);

  const res = await apiRequest(
    `/prices/historical?pair=${pair}&page=${page}&interval=${interval}${
      startDate ? "&start_date=" + startDate : ""
    }${endDate ? "&end_date=" + endDate : ""}${
      changer ? "&changer=" + changer : ""
    }`
  );

  if (!res.success) {
    console.error(res.error);
    return json(
      { message: "Failed to fetch historical rates" },
      { status: 500 }
    );
  }

  return json({ data: res.data }, { status: 200 });
}
