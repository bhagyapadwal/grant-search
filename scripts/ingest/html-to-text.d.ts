// The package ships JavaScript only. Declare the options used by the converter.
declare module "html-to-text" {
  export function compile(options: {
    wordwrap: false;
    selectors: { selector: string; format: string }[];
  }): (html: string) => string;
}
