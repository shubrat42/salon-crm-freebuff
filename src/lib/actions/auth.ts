"use server";

import { redirect } from "next/navigation";
import { login as doLogin, destroySession } from "@/lib/auth";

export async function loginAction(prevState: { error?: string } | undefined, formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const result = await doLogin(email, password);
  if (!result.ok) return { error: result.error };
  redirect("/");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
