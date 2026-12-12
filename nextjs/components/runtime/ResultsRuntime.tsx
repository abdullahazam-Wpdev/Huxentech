"use client";
import { useEffect } from "react";
import { initResults } from "@/lib/runtime/zh-shell";

/** Results carousels and count-up (original results.js). Renders nothing; runs after hydration and cleans up on unmount. */
export default function ResultsRuntime() {
  useEffect(() => initResults(), []);
  return null;
}
