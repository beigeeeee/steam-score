import { redirect, notFound } from "next/navigation";
import { adminDb } from "@/lib/firebase-admin";
import { getSessionUser } from "@/lib/auth/server";
import { JudgeInterface } from "./judge-interface";

interface Props {
  params: Promise<{ eventId: string }>;
}

export default async function ScoreEventPage({ params }: Props) {
  const { eventId } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/score/${eventId}`);
  if (user.role !== "judge") redirect("/");

  const grant = await adminDb
    .collection("events")
    .doc(eventId)
    .collection("judges")
    .doc(user.uid)
    .get();
  if (!grant.exists) redirect("/judge");

  const eventDoc = await adminDb.collection("events").doc(eventId).get();
  if (!eventDoc.exists) notFound();
  const eventData = eventDoc.data()!;

  const participantsSnap = await adminDb
    .collection("events")
    .doc(eventId)
    .collection("participants")
    .orderBy("createdAt")
    .get();

  const participants = participantsSnap.docs.map((p) => ({
    id: p.id,
    ...p.data(),
  })) as {
    id: string;
    name: string;
    projectTitle: string;
    grade?: string;
    type?: string;
    members?: string[];
    table?: number;
    location?: number;
  }[];

  return (
    <JudgeInterface
      event={{
        id: eventDoc.id,
        name: eventData.name as string,
        date: eventData.date as string,
        participants,
      }}
      judgeUid={user.uid}
      judgeName={user.displayName || user.email || user.phone || "Judge"}
    />
  );
}
