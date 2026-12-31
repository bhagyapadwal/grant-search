import { calendarLabels, deadlineTiming, forecastStatus } from "../lib/dates";
import { searchReturn } from "../lib/search";
import { watchDates } from "./dates";

document.querySelector<HTMLAnchorElement>(".back")!.href = searchReturn(document.referrer, location.origin);

const { california, federal } = document.querySelector<HTMLElement>("#updates")!.dataset;
const status = document.querySelector<HTMLElement>("#status")!;
const { deadline } = status.dataset;
const forecast = document.querySelector<HTMLElement>("#forecast");

watchDates({ california: california ?? null, federal: federal ?? null }, today => {
  if (deadline) {
    const timing = deadlineTiming(deadline, today);
    if (timing.closed) {
      for (const node of document.querySelectorAll<HTMLElement>("[data-current]")) node.hidden = true;
      status.textContent = `This grant closed on ${calendarLabels(deadline).full}.`;
      return;
    }
    const relative = document.querySelector<HTMLElement>("#relative")!;
    relative.textContent = timing.relative;
    relative.classList.toggle("urgent", timing.urgent);
  }
  if (forecast) forecast.textContent = forecastStatus(forecast.dataset.opens ?? null, deadline ?? null, today);
});
