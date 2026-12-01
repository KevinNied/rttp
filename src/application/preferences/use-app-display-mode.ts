"use client";

import { useSyncExternalStore } from "react";

import {
  readAppDisplayMode,
  subscribeToAppDisplayMode,
} from "@/infrastructure/browser/app-display-mode";

function serverDisplayMode() {
  return null;
}

export function useAppDisplayMode() {
  return useSyncExternalStore(
    subscribeToAppDisplayMode,
    readAppDisplayMode,
    serverDisplayMode,
  );
}
