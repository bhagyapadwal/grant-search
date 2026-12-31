import { compile } from "html-to-text";

const plainText = compile({
  wordwrap: false,
  selectors: [
    { selector: "a", format: "inline" },
    { selector: "img", format: "skip" },
  ],
});

export function text(value: string | null | undefined): string | null {
  if (!value) return null;
  const cleaned = plainText(value).replace(/\u200b/g, "").trim();
  return cleaned && !/^none$/i.test(cleaned) ? cleaned : null;
}
