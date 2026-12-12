"use client";
import { useEffect } from "react";
import { initContactForm } from "@/lib/runtime/zh-shell";

/** Mailto contact form (original contact-form.js). Renders nothing; runs after hydration and cleans up on unmount. */
export default function ContactFormRuntime() {
  useEffect(() => initContactForm(), []);
  return null;
}
