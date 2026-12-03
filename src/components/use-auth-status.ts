"use client";

import { useSyncExternalStore } from "react";
import {
  AUTH_CHANGE_EVENT,
  getToken,
  getTokenRole,
} from "@/api/auth.token";

export type AuthStatus = "checking" | "guest" | "user" | "admin";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(AUTH_CHANGE_EVENT, onChange);

  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(AUTH_CHANGE_EVENT, onChange);
  };
}

function getSnapshot(): AuthStatus {
  const token = getToken();
  if (!token) {
    return "guest";
  }

  return getTokenRole(token) === "admin" ? "admin" : "user";
}

function getServerSnapshot(): AuthStatus {
  return "checking";
}

export function useAuthStatus(): AuthStatus {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
