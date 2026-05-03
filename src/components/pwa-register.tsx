"use client";

import { useEffect } from "react";

/**
 * Registers the service worker so Chrome/Android can offer “Install app”.
 */
export function PwaRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      /* non-fatal: HTTP without SW, or restricted contexts */
    });
  }, []);

  return null;
}
