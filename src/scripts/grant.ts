import { closedMessage, deadlineTiming, forecastLabel, forecastNames, forecastOpening } from "../lib/dates";
import { searchReturn } from "../lib/search";
import { watchDates } from "./dates";
import { saveButton } from "./save";

const back = document.querySelector<HTMLAnchorElement>(".back")!;
const path = searchReturn(document.referrer, location.origin);
back.href = path;
if (path === "/upcoming/") back.textContent = "Back to Upcoming";
if (path === "/saved/") back.textContent = "Back to Saved";

const save = document.querySelector<HTMLElement>("#save")!;
save.append(saveButton({
  id: save.dataset.id!, title: document.querySelector("h1")!.textContent!, deadline: save.dataset.date ?? null,
}));

const { california, federal } = document.querySelector<HTMLElement>("#updates")!.dataset;
const status = document.querySelector<HTMLElement>("#status")!;
const { deadline } = status.dataset;
const forecast = document.querySelector<HTMLElement>("#forecast");

watchDates({ california: california ?? null, federal: federal ?? null }, today => {
  if (deadline) {
    const timing = deadlineTiming(deadline, today);
    if (timing.closed) {
      for (const node of document.querySelectorAll<HTMLElement>("[data-current]")) node.hidden = true;
      status.textContent = closedMessage(deadline, forecast !== null);
      return;
    }
    if (!forecast) {
      const relative = document.querySelector<HTMLElement>("#relative")!;
      relative.textContent = timing.relative;
      relative.classList.toggle("urgent", timing.urgent);
    }
  }
  if (forecast) {
    const label = forecastLabel(forecast.dataset.opens ?? null, deadline ?? null, forecast.dataset.updated ?? null, today);
    if (!label) {
      for (const node of document.querySelectorAll<HTMLElement>("[data-current]")) node.hidden = true;
      status.textContent = "This grant is no longer listed.";
      return;
    }
    forecast.textContent = forecastNames[label];
    if (forecast.dataset.opens) {
      const opening = forecastOpening(forecast.dataset.opens, null, label);
      document.querySelector("#opening-label")!.textContent = opening.heading;
      const date = document.querySelector("#opening-date")!;
      date.textContent = opening.value;
      if (opening.tag) {
        const tag = document.createElement("span");
        tag.className = "not-open";
        tag.textContent = opening.tag;
        date.append(tag);
      }
    }
  }
});
