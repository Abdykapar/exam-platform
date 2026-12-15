import { Inter, Inter_Tight } from "next/font/google";

// See classic/fonts.ts for why these are not preloaded.
const inter = Inter({ subsets: ["latin", "cyrillic", "cyrillic-ext"], variable: "--font-t-body", display: "swap", preload: false });
const interTight = Inter_Tight({
  subsets: ["latin", "cyrillic", "cyrillic-ext"], weight: ["600", "700", "800"], variable: "--font-t-display", display: "swap", preload: false,
});

export const fontClass = `${inter.variable} ${interTight.variable}`;
