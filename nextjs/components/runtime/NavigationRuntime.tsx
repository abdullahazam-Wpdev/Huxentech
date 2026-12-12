"use client";
import { useEffect } from "react";
import { initNavigation } from "@/lib/runtime/navigation";

/** Mega-menu behaviour (original /assets/navigation.js). Renders nothing; runs after hydration and cleans up on unmount. */
export default function NavigationRuntime() {
  useEffect(() => initNavigation(), []);
  return null;
}
