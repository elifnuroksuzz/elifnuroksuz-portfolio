import localFont from "next/font/local";
import type { ReactNode } from "react";
import "./globals.css";

const latin = localFont({
  src: "../fonts/archivo-latin.woff2",
  variable: "--font-latin",
  weight: "100 900",
  display: "swap",
  declarations: [
    { prop: "font-stretch", value: "62% 125%" },
    { prop: "unicode-range", value: "U+20-7E, U+A0-FF, U+131, U+152-153, U+2BC, U+2C6, U+2DA, U+2DC, U+2013-2014, U+2018-201A, U+201C-201E, U+2022, U+2026, U+2039-203A, U+2044, U+20AC, U+2122, U+2212" },
  ],
});

// ğ, ş, İ bu dosyada; önce bu aile denenir ki yedek font araya girmesin.
const latinExt = localFont({
  src: "../fonts/archivo-latin-ext.woff2",
  variable: "--font-ext",
  weight: "100 900",
  display: "swap",
  adjustFontFallback: false,
  declarations: [
    { prop: "font-stretch", value: "62% 125%" },
    { prop: "unicode-range", value: "U+100-130, U+132-151, U+154-17F, U+20BA" },
  ],
});

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr" className={`${latin.variable} ${latinExt.variable}`}>
      <body>{children}</body>
    </html>
  );
}
