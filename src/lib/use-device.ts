"use client";

import { useEffect, useSyncExternalStore } from "react";

export type DeviceKind = "phone" | "desktop";

function detectPhoneClient(): boolean {
  if (typeof window === "undefined") return false;
  const narrowViewport = window.matchMedia("(max-width: 767px)").matches;
  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const mobileUa = /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );
  // Treat narrow screens (< 768px) or small-screen mobile UAs with coarse pointers as phone
  return narrowViewport || (mobileUa && coarsePointer && window.innerWidth < 900);
}

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mql = window.matchMedia("(max-width: 767px)");
  const handleChange = () => callback();
  mql.addEventListener("change", handleChange);
  window.addEventListener("resize", handleChange, { passive: true });
  return () => {
    mql.removeEventListener("change", handleChange);
    window.removeEventListener("resize", handleChange);
  };
}

function getSnapshot(): DeviceKind {
  return detectPhoneClient() ? "phone" : "desktop";
}

function getServerSnapshot(): DeviceKind {
  return "desktop";
}

/**
 * Identifies whether the active client viewport/device is a phone (`< 768px` or mobile handset)
 * versus a laptop/desktop, without causing SSR hydration mismatches.
 */
export function useDevice(): { device: DeviceKind; isPhone: boolean; isLaptop: boolean } {
  const device = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    document.documentElement.dataset.device = device;
  }, [device]);

  return {
    device,
    isPhone: device === "phone",
    isLaptop: device === "desktop",
  };
}

/** Mounts global `data-device="phone" | "desktop"` detection on `<html>`. */
export function DeviceObserver() {
  useDevice();
  return null;
}
