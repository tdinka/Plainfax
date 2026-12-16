"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { rememberSource } from "@/lib/visitSource";

// Runs on every page view, including moves between pages inside the site.
export default function SourceTracker() {
  const pathname = usePathname();
  useEffect(() => {
    rememberSource();
  }, [pathname]);
  return null;
}
