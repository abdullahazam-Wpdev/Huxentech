"use client";
import { useEffect } from "react";
import { initHome, type Locale } from "@/lib/runtime/home";
import { initNavDropdowns } from "@/lib/runtime/navigation";

/** Homepage runtime (original inline scripts of index.html / zh/index.html). Renders nothing. */
export default function HomeRuntime({ locale }: { locale: Locale }) {
  useEffect(() => {
    const disposeHome = initHome(locale);
    const disposeDropdowns = initNavDropdowns();
    return () => {
      disposeDropdowns();
      disposeHome();
    };
  }, [locale]);
  return null;
}
