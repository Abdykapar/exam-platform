import { Playfair_Display, Source_Sans_3 } from "next/font/google";

// See classic/fonts.ts for why these are not preloaded. Playfair Display has no cyrillic-ext,
// so the Kyrgyz letters ө ү ң in headings fall back to Georgia.
const sourceSans = Source_Sans_3({ subsets: ["latin", "cyrillic", "cyrillic-ext"], variable: "--font-t-body", display: "swap", preload: false });
const playfair = Playfair_Display({ subsets: ["latin", "cyrillic"], weight: ["700"], variable: "--font-t-display", display: "swap", preload: false });

export const fontClass = `${sourceSans.variable} ${playfair.variable}`;
