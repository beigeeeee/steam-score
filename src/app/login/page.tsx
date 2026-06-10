import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/server";
import { landingPathForRole } from "@/lib/auth/roles";
import { LoginClient } from "./login-client";

interface Props {
  searchParams: Promise<{ next?: string }>;
}

export default async function LoginPage({ searchParams }: Props) {
  const { next } = await searchParams;
  const user = await getSessionUser();
  if (user) {
    redirect(next || landingPathForRole(user.role));
  }
  return <LoginClient next={next} />;
}
