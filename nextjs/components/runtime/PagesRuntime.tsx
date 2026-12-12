"use client";
import { useEffect } from "react";
import { initPages } from "@/lib/runtime/pages";

/** English inner-page runtime: field, GSAP/ScrollTrigger, Lenis, components (original /assets/v2/pages.js). Renders nothing; runs after hydration and cleans up on unmount. */
export default function PagesRuntime() {
  useEffect(() => initPages(), []);
  return null;
}
