import { json } from "@sveltejs/kit";

export function GET() {
  // Respond with a tiny JSON payload and disable caching
  return json(
    { status: "ok", timestamp: Date.now() },
    {
      headers: {
        "Cache-Control": "no-store, must-revalidate",
        "Content-Type": "application/json",
      },
    }
  );
}
