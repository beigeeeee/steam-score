import "server-only";
import { cookies } from "next/headers";
import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { isAdminEmail, type Role, type SessionUser } from "./roles";

const COOKIE_NAME = "session";
const SESSION_TTL_MS = 60 * 60 * 24 * 14 * 1000; // 14 days

export async function createSession(idToken: string): Promise<SessionUser> {
  const decoded = await adminAuth.verifyIdToken(idToken);
  const { uid, email = null, phone_number: phone = null, name = null } = decoded as {
    uid: string;
    email?: string | null;
    phone_number?: string | null;
    name?: string | null;
  };

  const [user, sessionCookie] = await Promise.all([
    upsertUser({
      uid,
      email: email ?? null,
      phone: phone ?? null,
      displayName: name ?? null,
    }),
    adminAuth.createSessionCookie(idToken, { expiresIn: SESSION_TTL_MS }),
  ]);

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, sessionCookie, {
    maxAge: SESSION_TTL_MS / 1000,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    sameSite: "lax",
  });

  return user;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(COOKIE_NAME)?.value;
  if (!cookie) return null;

  try {
    const decoded = await adminAuth.verifySessionCookie(cookie);
    const snap = await adminDb.collection("users").doc(decoded.uid).get();
    if (!snap.exists) return null;
    const data = snap.data() as Omit<SessionUser, "uid">;
    return {
      uid: decoded.uid,
      role: data.role,
      email: data.email,
      phone: data.phone,
      displayName: data.displayName,
    };
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function requireRole(role: Role): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user || user.role !== role) {
    throw new Error("Unauthorized");
  }
  return user;
}

async function upsertUser(input: {
  uid: string;
  email: string | null;
  phone: string | null;
  displayName: string | null;
}): Promise<SessionUser> {
  const ref = adminDb.collection("users").doc(input.uid);
  const snap = await ref.get();

  if (snap.exists) {
    const data = snap.data() as Omit<SessionUser, "uid">;
    const patch: Partial<SessionUser> = {};
    if (input.email && data.email !== input.email) patch.email = input.email;
    if (input.phone && data.phone !== input.phone) patch.phone = input.phone;
    if (input.displayName && data.displayName !== input.displayName) {
      patch.displayName = input.displayName;
    }
    if (Object.keys(patch).length > 0) await ref.update(patch);
    return {
      uid: input.uid,
      role: data.role,
      email: patch.email ?? data.email,
      phone: patch.phone ?? data.phone,
      displayName: patch.displayName ?? data.displayName,
    };
  }

  const role: Role = isAdminEmail(input.email) ? "admin" : "parent";
  const user: SessionUser = {
    uid: input.uid,
    role,
    email: input.email,
    phone: input.phone,
    displayName: input.displayName,
  };
  await ref.set({
    role,
    email: input.email,
    phone: input.phone,
    displayName: input.displayName,
    createdAt: new Date().toISOString(),
  });

  if (role === "parent") {
    await autoLinkParticipants(input.uid, input.email, input.phone);
  }
  return user;
}

async function autoLinkParticipants(
  uid: string,
  email: string | null,
  phone: string | null,
): Promise<void> {
  if (!email && !phone) return;

  const queries: Promise<FirebaseFirestore.QuerySnapshot>[] = [];
  if (email) {
    queries.push(
      adminDb.collectionGroup("participants").where("parentEmail", "==", email).get(),
    );
  }
  if (phone) {
    queries.push(
      adminDb.collectionGroup("participants").where("parentPhone", "==", phone).get(),
    );
  }

  const snaps = await Promise.all(queries);
  const batch = adminDb.batch();
  const seen = new Set<string>();
  let writes = 0;

  for (const snap of snaps) {
    for (const p of snap.docs) {
      if (seen.has(p.ref.path)) continue;
      seen.add(p.ref.path);
      if (!p.data().parentUid) {
        batch.update(p.ref, { parentUid: uid });
        writes++;
      }
    }
  }
  if (writes > 0) await batch.commit();
}
