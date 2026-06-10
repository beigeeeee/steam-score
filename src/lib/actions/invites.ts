"use server";

import { adminDb } from "@/lib/firebase-admin";
import { getSessionUser } from "@/lib/auth/server";
import { nanoid } from "nanoid";

async function requireAdmin() {
  const user = await getSessionUser();
  if (!user) return { error: "Not authenticated" as const, user: null };
  if (user.role !== "admin") return { error: "Forbidden" as const, user: null };
  return { error: null, user };
}

async function createInvite(input: {
  type: "judge" | "parent";
  eventId: string;
  participantId?: string;
  createdBy: string;
}): Promise<string> {
  const token = nanoid(16);
  await adminDb.collection("invites").doc(token).set({
    type: input.type,
    eventId: input.eventId,
    participantId: input.participantId ?? null,
    token,
    createdBy: input.createdBy,
    createdAt: new Date().toISOString(),
    revoked: false,
  });
  return token;
}

export async function createJudgeInvite(eventId: string) {
  const auth = await requireAdmin();
  if (auth.error) return { error: auth.error };

  const eventDoc = await adminDb.collection("events").doc(eventId).get();
  if (!eventDoc.exists) return { error: "Event not found" };

  const token = await createInvite({
    type: "judge",
    eventId,
    createdBy: auth.user.uid,
  });
  return { token };
}

export async function createParentInvite(eventId: string, participantId: string) {
  const auth = await requireAdmin();
  if (auth.error) return { error: auth.error };

  const participantDoc = await adminDb
    .collection("events")
    .doc(eventId)
    .collection("participants")
    .doc(participantId)
    .get();
  if (!participantDoc.exists) return { error: "Participant not found" };

  const token = await createInvite({
    type: "parent",
    eventId,
    participantId,
    createdBy: auth.user.uid,
  });
  return { token };
}

type RedeemResult =
  | { ok: true; redirectTo: string }
  | { ok: false; error: string };

export async function redeemInvite(token: string): Promise<RedeemResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Not authenticated" };

  const inviteRef = adminDb.collection("invites").doc(token);
  const inviteSnap = await inviteRef.get();
  if (!inviteSnap.exists) return { ok: false, error: "Invite not found" };

  const invite = inviteSnap.data() as {
    type: "judge" | "parent";
    eventId: string;
    participantId?: string;
    revoked?: boolean;
  };
  if (invite.revoked) return { ok: false, error: "This invite has been revoked." };

  if (invite.type === "judge") {
    return redeemJudgeInvite(user.uid, user.role, invite.eventId);
  }
  if (invite.type === "parent") {
    if (!invite.participantId) return { ok: false, error: "Invalid parent invite" };
    return redeemParentInvite(user.uid, user.role, invite.eventId, invite.participantId);
  }
  return { ok: false, error: "Unknown invite type" };
}

async function redeemJudgeInvite(
  uid: string,
  currentRole: "admin" | "judge" | "parent",
  eventId: string,
): Promise<RedeemResult> {
  if (currentRole === "admin") {
    return { ok: false, error: "Admin accounts can't be assigned as judges. Use a different account." };
  }

  if (currentRole === "parent") {
    // Allow promotion only if no parent grants exist
    const kidsSnap = await adminDb
      .collectionGroup("participants")
      .where("parentUid", "==", uid)
      .limit(1)
      .get();
    if (!kidsSnap.empty) {
      return {
        ok: false,
        error: "This account already has students linked. Use a different account to judge.",
      };
    }
    await adminDb.collection("users").doc(uid).update({ role: "judge" });
  }

  const userRef = adminDb.collection("users").doc(uid);
  const judgeRef = adminDb
    .collection("events")
    .doc(eventId)
    .collection("judges")
    .doc(uid);

  await adminDb.runTransaction(async (tx) => {
    // Firestore requires all reads before any writes in a transaction.
    const userSnap = await tx.get(userRef);
    const data = userSnap.data() || {};
    const events = (data.judgeEvents as string[] | undefined) || [];
    tx.set(judgeRef, { uid, addedAt: new Date().toISOString() }, { merge: true });
    if (!events.includes(eventId)) {
      tx.update(userRef, { judgeEvents: [...events, eventId] });
    }
  });

  return { ok: true, redirectTo: `/score/${eventId}` };
}

async function redeemParentInvite(
  uid: string,
  currentRole: "admin" | "judge" | "parent",
  eventId: string,
  participantId: string,
): Promise<RedeemResult> {
  if (currentRole === "admin") {
    return { ok: false, error: "Admin accounts can't claim a participant. Use a different account." };
  }
  if (currentRole === "judge") {
    return {
      ok: false,
      error: "This account is registered as a judge. Use a different account to register a student.",
    };
  }

  const participantRef = adminDb
    .collection("events")
    .doc(eventId)
    .collection("participants")
    .doc(participantId);
  const participantSnap = await participantRef.get();
  if (!participantSnap.exists) return { ok: false, error: "Participant not found" };

  const data = participantSnap.data()!;
  if (data.parentUid && data.parentUid !== uid) {
    return { ok: false, error: "This student is already linked to another parent." };
  }

  await participantRef.update({ parentUid: uid });
  return { ok: true, redirectTo: `/parent` };
}
