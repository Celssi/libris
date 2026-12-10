"use client";

import { useEffect } from "react";
import { startPwaUpdates } from "@/lib/pwaUpdate";

/**
 * Registers the service worker so Chrome and Android can offer install,
 * and reloads the open page when a new deploy is waiting.
 */
export function PwaRegister() {
  useEffect(() => {
    startPwaUpdates();
  }, []);

  return null;
}
