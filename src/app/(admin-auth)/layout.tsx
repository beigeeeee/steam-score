import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/server";
import { landingPathForRole } from "@/lib/auth/roles";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/admin/dashboard");
  }
  if (user.role !== "admin") {
    redirect(landingPathForRole(user.role));
  }

  return <>{children}</>;
}
