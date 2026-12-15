"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { installPixels, trackPageView } from "@/lib/pixels-client";

/* Storefront only. Nothing loads when no IDs are set in the dashboard. */
export default function Pixels({ meta, tiktok }: { meta: string[]; tiktok: string[] }) {
  const pathname = usePathname();
  const enabled = meta.length > 0 || tiktok.length > 0;

  useEffect(() => {
    if (enabled) installPixels(meta, tiktok);
  }, [enabled, meta, tiktok]);

  useEffect(() => {
    if (enabled) trackPageView();
  }, [enabled, pathname]);

  return null;
}
