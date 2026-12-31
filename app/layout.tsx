import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Amanda — Find your people",
  description: "A place to share moments, meet people and stay connected.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
