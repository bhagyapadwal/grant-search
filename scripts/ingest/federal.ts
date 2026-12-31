import { compile } from "html-to-text";
import { z } from "zod";
import { federalDate } from "../../src/lib/dates.ts";
import { grantSchema, mapCategories, type Grant } from "../../src/lib/schema.ts";

const optionalText = z.string().nullish();
const label = z.object({ description: z.string() });
const fields = z.object({
  synopsisDesc: optionalText,
  forecastDesc: optionalText,
  postingDateStr: optionalText,
  estSynopsisPostingDateStr: optionalText,
  responseDateStr: optionalText,
  responseDateDesc: optionalText,
  estApplicationResponseDateStr: optionalText,
  estApplicationResponseDateDesc: optionalText,
  awardFloor: optionalText,
  awardCeiling: optionalText,
  costSharing: z.boolean().nullish(),
  fundingInstruments: z.array(label),
  fundingActivityCategories: z.array(label),
  applicantEligibilityDesc: optionalText,
  agencyContactName: optionalText,
  agencyContactEmail: optionalText,
  agencyContactPhone: optionalText,
  fundingDescLinkUrl: optionalText,
  lastUpdatedDate: optionalText,
});

const detail = z.object({
  id: z.int().positive(),
  opportunityTitle: z.string(),
  opportunityNumber: optionalText,
  agencyDetails: z.object({ agencyName: z.string() }),
  ost: z.enum(["POSTED", "FORECASTED"]),
  synopsis: z.unknown().optional(),
  forecast: z.unknown().optional(),
});

const plainText = compile({
  wordwrap: false,
  selectors: [
    { selector: "a", format: "inline" },
    { selector: "img", format: "skip" },
  ],
});

function text(value: string | null | undefined): string | null {
  if (!value) return null;
  const cleaned = plainText(value).replace(/\u200b/g, "").trim();
  return cleaned && !/^none$/i.test(cleaned) ? cleaned : null;
}

function amount(value: string | null | undefined): number | null {
  const raw = text(value);
  if (!raw) return null;
  const number = Number(raw.replaceAll(",", ""));
  return number === 0 ? null : number;
}

function fundingType(label: string): Grant["fundingTypes"][number] {
  switch (label.toLowerCase()) {
    case "grant": return "grant";
    case "cooperative agreement": return "cooperative-agreement";
    case "procurement contract": return "contract";
    case "loan":
    case "direct loan": return "loan";
    default: return "other";
  }
}

export function convertFederal(input: unknown, today: string): Grant {
  const data = detail.parse(input);
  // Posted opportunities can still contain an older forecast.
  const open = data.ost === "POSTED";
  const record = fields.parse(open ? data.synopsis : data.forecast);
  const description = text(open ? record.synopsisDesc : record.forecastDesc) ?? "";
  const opensText = text(open ? record.postingDateStr : record.estSynopsisPostingDateStr);
  const opens = federalDate(opensText);
  const dueText = text(open ? record.responseDateStr : record.estApplicationResponseDateStr);
  const due = federalDate(dueText);
  const dueNote = text(open ? record.responseDateDesc : record.estApplicationResponseDateDesc);
  const guidelines = record.fundingDescLinkUrl?.trim();
  const types = record.fundingInstruments.map(({ description }) => fundingType(description));
  const categories = record.fundingActivityCategories.map(({ description }) => text(description) ?? "");

  return grantSchema.parse({
    id: "fed-" + data.id,
    source: "federal",
    status: open ? "open" : "upcoming",
    title: text(data.opportunityTitle),
    number: text(data.opportunityNumber),
    agency: text(data.agencyDetails.agencyName),
    fundingTypes: [...new Set(types)],
    categories: mapCategories("federal", categories),
    shortText: Array.from(description).slice(0, 200).join("").trimEnd(),
    description,
    eligibilityNotes: text(record.applicantEligibilityDesc),
    amountMin: amount(record.awardFloor),
    amountMax: amount(record.awardCeiling),
    matching: { required: record.costSharing ?? null, note: null },
    opens,
    opensNote: opens ? null : opensText,
    deadline: {
      kind: due ? "date" : "not-listed",
      date: due,
      note: [due ? null : dueText, dueNote].filter(Boolean).join("\n") || null,
    },
    forecastLabel: null,
    geography: null,
    contact: {
      name: text(record.agencyContactName),
      email: text(record.agencyContactEmail),
      phone: text(record.agencyContactPhone),
    },
    officialUrl: "https://www.grants.gov/search-results-detail/" + data.id,
    alsoListedAt: null,
    guidelinesUrl: guidelines && /^https?:\/\//i.test(guidelines) && URL.canParse(guidelines)
      ? guidelines : null,
    firstSeen: today,
    firstSeenOpen: open ? today : null,
    sourceUpdated: federalDate(text(record.lastUpdatedDate)),
  });
}
