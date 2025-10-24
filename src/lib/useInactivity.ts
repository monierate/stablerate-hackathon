import { browser } from "$app/environment";

export function useInactivity(
  timeoutMinutes: number,
  onInactive: () => void,
  events: string[] = ["mousemove", "keydown", "scroll", "touchstart"]
) {
  if (!browser) return { start: () => {}, stop: () => {} };

  let lastActivity = Date.now();
  let interval: ReturnType<typeof setInterval> | null = null;
  const intervalMs = timeoutMinutes * 60_000; // convert minutes → milliseconds

  function markActivity() {
    lastActivity = Date.now();
  }

  function checkInactivity() {
    const elapsed = Date.now() - lastActivity;
    if (elapsed >= intervalMs) {
      onInactive();
      lastActivity = Date.now(); // reset so it won’t spam callback each tick
    }
  }

  function start() {
    events.forEach((e) => window.addEventListener(e, markActivity));
    interval = setInterval(checkInactivity, intervalMs);
  }

  function stop() {
    events.forEach((e) => window.removeEventListener(e, markActivity));
    if (interval) clearInterval(interval);
  }

  return { start, stop };
}
