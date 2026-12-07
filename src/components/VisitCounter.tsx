"use client";
// Cloudflare Web Analytics (cookieless page-view counts, mentioned on the Privacy
// page), left out on the owner's own devices so the Visits row in the stats report
// (scripts/stats.mjs) counts customers. Opening the site once at faxjustonce.com/#owner
// marks a device as the owner's; it stays marked until the browser's site data is cleared.
import Script from "next/script";
import { useEffect, useState } from "react";

const OWNER_KEY = "fjo-owner";

export default function VisitCounter() {
  const [count, setCount] = useState(false);
  useEffect(() => {
    try {
      if (window.location.hash === "#owner") localStorage.setItem(OWNER_KEY, "1");
      setCount(localStorage.getItem(OWNER_KEY) !== "1");
    } catch {
      setCount(true); // storage blocked: count the visit as usual
    }
  }, []);
  if (!count) return null;
  return (
    <Script
      src="https://static.cloudflareinsights.com/beacon.min.js"
      data-cf-beacon='{"token": "4200057a0bdf4025992003787d48ca7a"}'
      strategy="afterInteractive"
    />
  );
}
