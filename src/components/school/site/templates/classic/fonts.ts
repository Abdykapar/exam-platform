import { Manrope } from "next/font/google";

// cyrillic-ext carries the Kyrgyz letters ө ү ң. Not preloaded: every template's fonts are
// declared on every school page, and the browser fetches only the ones the page uses.
const manrope = Manrope({ subsets: ["latin", "cyrillic", "cyrillic-ext"], variable: "--font-t-body", display: "swap", preload: false });

export const fontClass = manrope.variable;
