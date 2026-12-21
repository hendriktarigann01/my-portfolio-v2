import type { Metadata } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-arcade-display",
  weight: ["500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-arcade-mono",
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Arcade | HT Solution Lab",
  description:
    "7 original mobile-first web arcade games with console-style launcher and global leaderboard.",
};

export default function ArcadeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} min-h-dvh bg-[#09090b] text-[#f4f4f5] antialiased selection:bg-[#e5a93c] selection:text-[#09090b]`}
    >
      {children}
    </div>
  );
}
