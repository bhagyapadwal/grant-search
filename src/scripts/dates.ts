import { californiaToday, sourceDates } from "../lib/dates";
import type { GrantList } from "../lib/search";

// A bookmarked page can survive a California midnight, including in the back/forward cache.
export function watchDates(lastUpdated: GrantList["lastUpdated"], refresh: (today: string) => void) {
  let today: string;
  function checkDay() {
    const now = californiaToday();
    if (now === today) return;
    today = now;
    const { updates, warning } = sourceDates(lastUpdated, today);
    document.querySelector("#updates")!.textContent = updates;
    const alert = document.querySelector<HTMLElement>("#warning")!;
    alert.hidden = !warning;
    alert.textContent = warning;
    refresh(today);
  }
  window.setInterval(checkDay, 60_000);
  window.addEventListener("pageshow", checkDay);
  document.addEventListener("visibilitychange", checkDay);
  checkDay();
}
