import { upcomingListings, type GrantList, type Listing } from "../lib/search";
import { watchDates } from "./dates";
import { element, row } from "./row";

const list = document.querySelector<HTMLElement>("#forecasts")!;
const count = document.querySelector("#count")!;
const { california, federal } = document.querySelector<HTMLElement>("#updates")!.dataset;
const grants: (Listing & GrantList["listingInfo"][string])[] = JSON.parse(list.dataset.grants!);

watchDates({ california: california ?? null, federal: federal ?? null }, today => {
  const { upcoming, delayed } = upcomingListings(grants, today);
  const total = upcoming.length + delayed.length;
  count.textContent = total
    ? `${total} forecast${total === 1 ? "" : "s"} in total.` : "No upcoming listings right now.";
  if (delayed.length) count.textContent += ` ${delayed.length} may be delayed.`;

  list.replaceChildren();
  function section(title: string, listings: typeof grants) {
    if (!listings.length) return;
    const group = element("section");
    group.append(element("h2", title), ...listings.map(grant => row(grant, today, false)));
    list.append(group);
  }
  section("Expected openings", upcoming);
  section("Expected opening date has passed", delayed);
});
