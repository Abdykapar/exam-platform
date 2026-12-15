import { M_PLUS_Rounded_1c } from "next/font/google";

// See classic/fonts.ts for why this is not preloaded. Not a variable font: list the weights used.
const rounded = M_PLUS_Rounded_1c({
  subsets: ["latin", "cyrillic", "cyrillic-ext"], weight: ["400", "500", "700", "800"], variable: "--font-t-body", display: "swap", preload: false,
});

export const fontClass = rounded.variable;
