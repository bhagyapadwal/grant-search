import { z } from "zod";
import { isBefore } from "./dates.ts";

const sourceSchema = z.enum(["federal", "california"]);
type Source = z.infer<typeof sourceSchema>;

export const categoryTable = {
  "Agriculture & Food": {
    federal: ["Agriculture", "Food and Nutrition"],
    california: ["Agriculture", "Food & Nutrition", "Animal Services"],
  },
  "Arts & Libraries": { federal: ["Humanities"], california: ["Libraries and Arts"] },
  "Business, Housing & Community": {
    federal: ["Business and Commerce", "Community Development", "Housing", "Opportunity Zone Benefits"],
    california: ["Housing, Community and Economic Development"],
  },
  "Consumer Protection": { federal: ["Consumer Protection"], california: ["Consumer Protection"] },
  "Disadvantaged Communities": { federal: [], california: ["Disadvantaged Communities"] },
  "Disaster Relief": { federal: [], california: ["Disaster Prevention & Relief"] },
  "Education & Workforce": {
    federal: ["Education", "Employment, Labor and Training"],
    california: ["Education", "Employment, Labor & Training"],
  },
  Energy: { federal: ["Energy"], california: ["Energy"] },
  "Environment & Water": {
    federal: ["Environment", "Natural Resources"],
    california: ["Environment & Water", "Parks & Recreation"],
  },
  "Health & Social Services": {
    federal: ["Health", "Income Security and Social Services"],
    california: ["Health & Human Services"],
  },
  "Law & Justice": {
    federal: ["Law, Justice and Legal Services"],
    california: ["Law, Justice, and Legal Services"],
  },
  "Science & Technology": {
    federal: ["Science and Technology and other Research and Development", "Information and Statistics"],
    california: ["Science, Technology, and Research & Development"],
  },
  Transportation: { federal: [], california: ["Transportation"] },
  "Veterans & Military": { federal: [], california: ["Veterans & Military"] },
} satisfies Record<string, Record<Source, string[]>>;

const categoryNames: Record<Source, Map<string, string>> = {
  federal: new Map(),
  california: new Map(),
};
for (const [name, labels] of Object.entries(categoryTable)) {
  for (const source of sourceSchema.options) {
    for (const label of labels[source]) categoryNames[source].set(label, name);
  }
}

export function mapCategories(source: Source, labels: string | readonly string[]): string[] {
  const values = typeof labels === "string" ? [labels] : labels;
  const names = new Set<string>();
  for (const value of values) {
    for (const part of source === "california" ? value.split(";") : [value]) {
      const label = part.trim();
      if (!label) continue;
      const name = categoryNames[source].get(label);
      if (!name) console.warn(`Unknown ${source} category: ${label}`);
      names.add(name ?? "Other");
    }
  }
  return [...names];
}

const date = z.iso.date();
const link = z.url({ protocol: /^https?$/i }).regex(/^https?:\/\//i);
const requiredText = z.string().trim().min(1);
const optionalText = z.string().nullable();
const amount = z.number().positive().nullable();
const plainText = z.string().refine((text) => !/<\/?[a-z][^>]*>/i.test(text), "Expected plain text");

const commonSchema = z.strictObject({
  id: z.string().regex(/^(fed|ca)-\d+$/),
  source: sourceSchema,
  title: requiredText,
  agency: requiredText,
  officialUrl: link,
  firstSeen: date,
  firstSeenOpen: date.nullable(),
}).refine(
  ({ id, source }) => id.startsWith(source === "federal" ? "fed-" : "ca-"),
  { path: ["id"], message: "ID must match the grant source" },
).refine(
  ({ firstSeen, firstSeenOpen }) => firstSeenOpen === null || !isBefore(firstSeenOpen, firstSeen),
  { path: ["firstSeenOpen"], message: "Cannot precede firstSeen" },
);

const deadlineSchema = z.strictObject({
  kind: z.enum(["date", "ongoing", "not-listed"]),
  date: date.nullable(),
  note: optionalText,
}).refine(
  (deadline) => (deadline.kind === "date") === (deadline.date !== null),
  { path: ["date"], message: "Only a dated deadline must have a date" },
);

export const grantSchema = commonSchema.safeExtend({
  status: z.enum(["open", "upcoming"]),
  number: optionalText,
  fundingTypes: z.array(z.enum(["grant", "loan", "cooperative-agreement", "contract", "other"])).min(1),
  categories: z.array(z.enum([...Object.keys(categoryTable), "Other"])),
  shortText: plainText,
  description: plainText,
  eligibilityNotes: optionalText,
  amountMin: amount,
  amountMax: amount,
  matching: z.strictObject({ required: z.boolean().nullable(), note: optionalText }),
  opens: date.nullable(),
  opensNote: optionalText,
  deadline: deadlineSchema,
  forecastLabel: z.enum(["expected", "may-be-delayed", "date-not-announced"]).nullable(),
  geography: optionalText,
  contact: z.strictObject({ name: optionalText, email: optionalText, phone: optionalText }),
  alsoListedAt: z.strictObject({ source: sourceSchema, url: link }).nullable(),
  guidelinesUrl: link.nullable(),
  sourceUpdated: date.nullable(),
}).refine(
  ({ amountMin, amountMax }) => amountMin === null || amountMax === null || amountMin <= amountMax,
  { path: ["amountMax"], message: "Maximum cannot be below minimum" },
).refine(
  ({ status, firstSeenOpen }) => (status === "open") === (firstSeenOpen !== null),
  { path: ["firstSeenOpen"], message: "Only open grants must have a first open date" },
).refine(
  ({ status, forecastLabel }) => status === "upcoming" || forecastLabel === null,
  { path: ["forecastLabel"], message: "Open grants cannot have a forecast label" },
).refine(
  ({ source, alsoListedAt }) => alsoListedAt?.source !== source,
  { path: ["alsoListedAt"], message: "Second listing must be from the other source" },
);

export const archivedGrantSchema = commonSchema.safeExtend({
  deadline: date.nullable(),
  reason: z.enum(["closed", "removed"]),
  archivedOn: date,
}).refine(
  ({ archivedOn, firstSeen, firstSeenOpen }) => !isBefore(archivedOn, firstSeenOpen ?? firstSeen),
  { path: ["archivedOn"], message: "Cannot archive a grant before seeing it" },
);

export type Grant = z.infer<typeof grantSchema>;
export type ArchivedGrant = z.infer<typeof archivedGrantSchema>;
