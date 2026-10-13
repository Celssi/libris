"use client";

import { useEffect } from "react";
import { startPwaUpdates } from "@/lib/pwaUpdate";

/**
 * Registers the service worker so Chrome/Android can offer install,
 * and reloads phones when a new version is waiting.
 */
export function PwaRegister() {
  useEffect(() => {
    startPwaUpdates();
  }, []);

  return null;
}
