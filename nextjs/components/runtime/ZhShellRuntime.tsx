"use client";
import { useEffect } from "react";
import { initZhShell } from "@/lib/runtime/zh-shell";

/** Chinese shell behaviour (original inner-shell.js + site.js). Renders nothing; runs after hydration and cleans up on unmount. */
export default function ZhShellRuntime() {
  useEffect(() => initZhShell(), []);
  return null;
}
