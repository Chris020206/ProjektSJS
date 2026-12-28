"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { hasSavedWork } from "@/lib/storage";

const subscribe = () => () => {};

/** Knappen till verktyget. Den som redan har börjat får veta att arbetet finns kvar. */
export function StartLink({ className }: { className?: string }) {
  const saved = useSyncExternalStore(subscribe, hasSavedWork, () => false);
  return <Link href="/verktyg" className={className}>{saved ? "Fortsätt där du var" : "Kom igång"}</Link>;
}
