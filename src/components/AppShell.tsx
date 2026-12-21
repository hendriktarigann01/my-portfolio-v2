"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { SmoothScrollProvider } from "@/components/SmoothScrollProvider";
import { CursorFollow } from "@/components/CursorFollow";
import { Preloader } from "@/components/Preloader";
import { GlobalIllustrations } from "@/components/GlobalIllustrations";
import { ChatWidget } from "@/components/ChatWidget";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const isCatSimulator = pathname?.startsWith("/lab/cat-simulator") ?? false;
  const isArcade = pathname?.startsWith("/lab/arcade") ?? false;

  useEffect(() => {
    document.body.classList.toggle("cat-simulator-mode", isCatSimulator);
    document.body.classList.toggle("arcade-mode", isArcade);

    return () => {
      document.body.classList.remove("cat-simulator-mode");
      document.body.classList.remove("arcade-mode");
    };
  }, [isCatSimulator, isArcade]);

  if (isCatSimulator) {
    return <main className="w-full min-h-screen">{children}</main>;
  }

  if (isArcade) {
    return (
      <main className="w-full min-h-dvh bg-[#09090b] text-[#f4f4f5]">
        {children}
      </main>
    );
  }

  return (
    <>
      <SmoothScrollProvider>
        <Preloader />
        <GlobalIllustrations />
        <CursorFollow />
        <Navbar />
        {children}
        <Footer />
      </SmoothScrollProvider>
      <ChatWidget />
    </>
  );
}
