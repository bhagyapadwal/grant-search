import { z } from "zod";
import { portalDate } from "../../src/lib/dates.ts";
import { grantSchema, mapCategories, type Grant } from "../../src/lib/schema.ts";
import { text } from "./text.ts";

const optionalText = z.string().nullish().transform(text);
const portalRecord = z.object({
  PortalID: z.int().positive(),
  GrantID: optionalText,
  Status: z.string().trim().toLowerCase().pipe(z.enum(["active", "forecasted"])),
  LastUpdated: optionalText,
  AgencyDept: z.string().transform(text),
  Title: z.string().transform(text),
  Type: z.string(),
  Categories: optionalText,
  Purpose: optionalText,
  Description: optionalText,
  ApplicantTypeNotes: optionalText,
  Geography: optionalText,
  MatchingFunds: optionalText,
  MatchingFundsNotes: optionalText,
  EstAmounts: optionalText,
  OpenDate: optionalText,
  ApplicationDeadline: optionalText,
  GrantURL: z.string().trim().nullish(),
  ContactInfo: optionalText,
});

function amounts(value: string | null) {
  const range = value?.match(/^Between \$([\d,]+(?:\.\d{2})?) and \$([\d,]+(?:\.\d{2})?)$/i);
  if (!range) return { amountMin: null, amountMax: null };
  const min = Number(range[1].replaceAll(",", ""));
  const max = Number(range[2].replaceAll(",", ""));
  // California uses a $1 floor as a placeholder for a maximum-only award.
  return { amountMin: min === 1 || min === 0 ? null : min, amountMax: max || null };
}

function matching(value: string | null, notes: string | null): Grant["matching"] {
  if (value && /^\d+(?:\.\d+)?\s*%$/.test(value)) {
    return { required: true, note: [value, notes].filter(Boolean).join("\n") };
  }
  const label = value?.toLowerCase();
  if (label === "not required") return { required: false, note: notes };
  if (label === "required") return { required: true, note: notes };
  return { required: null, note: [value, notes].filter(Boolean).join("\n") || null };
}

function contact(info: string | null): Grant["contact"] {
  const result: Grant["contact"] = { name: null, email: null, phone: null };
  for (const part of info?.split(";") ?? []) {
    const match = part.trim().match(/^(name|email|tel):\s*(.*)$/i);
    if (!match) continue;
    const key = match[1].toLowerCase();
    const value = text(match[2]);
    if (key === "name") result.name = value;
    if (key === "email") result.email = value;
    if (key === "tel") result.phone = value;
  }
  return result;
}

export function convertCalifornia(input: unknown, today: string): Grant {
  const record = portalRecord.parse(input);
  const open = record.Status === "active";
  const description = [record.Purpose, record.Description].filter(Boolean).join("\n\n");
  const opens = portalDate(record.OpenDate);
  const note = record.ApplicationDeadline;
  const date = portalDate(note);
  const guidelines = record.GrantURL;

  return grantSchema.parse({
    id: "ca-" + record.PortalID,
    source: "california",
    status: open ? "open" : "upcoming",
    title: record.Title,
    number: record.GrantID,
    agency: record.AgencyDept,
    fundingTypes: record.Type.split(";").map(type => type.trim().toLowerCase()),
    categories: mapCategories("california", record.Categories ?? ""),
    shortText: Array.from(description).slice(0, 200).join("").trimEnd(),
    description,
    eligibilityNotes: record.ApplicantTypeNotes,
    ...amounts(record.EstAmounts),
    matching: matching(record.MatchingFunds, record.MatchingFundsNotes),
    opens,
    opensNote: opens ? null : record.OpenDate,
    deadline: {
      kind: date ? "date" : note?.toLowerCase() === "ongoing" ? "ongoing" : "not-listed",
      date,
      note,
    },
    forecastLabel: null,
    geography: record.Geography,
    contact: contact(record.ContactInfo),
    officialUrl: "https://www.grants.ca.gov/?p=" + record.PortalID,
    alsoListedAt: null,
    guidelinesUrl: guidelines && /^https?:\/\//i.test(guidelines) && URL.canParse(guidelines)
      ? guidelines : null,
    firstSeen: today,
    firstSeenOpen: open ? today : null,
    sourceUpdated: portalDate(record.LastUpdated),
  });
}
