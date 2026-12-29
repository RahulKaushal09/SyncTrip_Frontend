import localFont from "next/font/local";

/** SyncTrip brand fonts, loaded only by the pages that use them. */
const clash = localFont({
  src: "./ClashDisplay-Semibold.woff2",
  weight: "600",
  variable: "--font-clash",
  display: "swap",
});

const satoshi = localFont({
  src: [
    { path: "./Satoshi-Medium.woff2", weight: "500" },
    { path: "./Satoshi-Bold.woff2", weight: "700" },
  ],
  variable: "--font-satoshi",
  display: "swap",
});

export const brandFonts = `${clash.variable} ${satoshi.variable}`;
