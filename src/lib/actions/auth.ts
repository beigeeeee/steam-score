"use server";

import { redirect } from "next/navigation";
import {
  clearSession as clearSessionCore,
  getSessionUser,
} from "@/lib/auth/server";

export async function getSessionUid(): Promise<string | null> {
  const user = await getSessionUser();
  return user?.uid ?? null;
}

export async function getCurrentUser() {
  return getSessionUser();
}

export async function clearSession() {
  await clearSessionCore();
}

export async function logoutAndRedirect() {
  await clearSessionCore();
  redirect("/login");
}
