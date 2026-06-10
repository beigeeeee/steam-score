export type Role = "admin" | "judge" | "parent";

export type SessionUser = {
  uid: string;
  role: Role;
  email: string | null;
  phone: string | null;
  displayName: string | null;
};

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const list = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}

export function landingPathForRole(role: Role): string {
  switch (role) {
    case "admin":
      return "/admin/dashboard";
    case "judge":
      return "/judge";
    case "parent":
      return "/parent";
  }
}
