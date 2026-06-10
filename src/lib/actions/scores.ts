"use server";

import { adminDb } from "@/lib/firebase-admin";
import { scoreSchema } from "@/lib/schemas";
import { getSessionUser } from "@/lib/auth/server";

async function requireJudgeForEvent(eventId: string) {
  const user = await getSessionUser();
  if (!user) return { error: "Not authenticated" as const, user: null };
  if (user.role !== "judge") return { error: "Forbidden" as const, user: null };
  const grant = await adminDb
    .collection("events")
    .doc(eventId)
    .collection("judges")
    .doc(user.uid)
    .get();
  if (!grant.exists) return { error: "Forbidden" as const, user: null };
  return { error: null, user };
}

function judgeDisplayName(user: { displayName: string | null; email: string | null; phone: string | null }) {
  return user.displayName || user.email || user.phone || "Judge";
}

export async function submitScore(data: {
  eventId: string;
  participantId: string;
  creativity: number;
  thoroughness: number;
  clarity: number;
  studentIndependence: number;
  feedback?: string;
}) {
  const auth = await requireJudgeForEvent(data.eventId);
  if (auth.error) return { error: auth.error };

  const judgeName = judgeDisplayName(auth.user);
  const parsed = scoreSchema.safeParse({ ...data, judgeName });
  if (!parsed.success) return { error: parsed.error.message };

  const { participantId, creativity, thoroughness, clarity, studentIndependence, feedback } = parsed.data;
  const total = creativity + thoroughness + clarity + studentIndependence;
  const scoreId = `${auth.user.uid}_${participantId}`;

  await adminDb
    .collection("events")
    .doc(data.eventId)
    .collection("scores")
    .doc(scoreId)
    .set({
      participantId,
      judgeUid: auth.user.uid,
      judgeName,
      creativity,
      thoroughness,
      clarity,
      studentIndependence,
      feedback: feedback || "",
      total,
      submittedAt: new Date().toISOString(),
    });

  return { success: true };
}

export async function markNoShow(data: {
  eventId: string;
  participantId: string;
}): Promise<{ success?: boolean; error?: string }> {
  const auth = await requireJudgeForEvent(data.eventId);
  if (auth.error) return { error: auth.error };

  try {
    const judgeName = judgeDisplayName(auth.user);
    const scoreId = `${auth.user.uid}_${data.participantId}`;

    await adminDb
      .collection("events")
      .doc(data.eventId)
      .collection("scores")
      .doc(scoreId)
      .set({
        participantId: data.participantId,
        judgeUid: auth.user.uid,
        judgeName,
        creativity: 0,
        thoroughness: 0,
        clarity: 0,
        studentIndependence: 0,
        feedback: "",
        total: 0,
        noShow: true,
        submittedAt: new Date().toISOString(),
      });

    return { success: true };
  } catch {
    return { error: "Failed to mark no show" };
  }
}
