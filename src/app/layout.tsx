import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hold On — Verify Before You Pay",
  description:
    "Hold on. Verify. Then act. Calm, spoken step-by-step guidance to stop AI cloned-voice family emergency scams before any money is lost.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b1426",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#0b1426] font-sans text-slate-50 antialiased selection:bg-amber-300 selection:text-slate-950">
        {children}
      </body>
    </html>
  );
}
