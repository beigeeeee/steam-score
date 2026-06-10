import { redirect, notFound } from "next/navigation";
import { adminDb } from "@/lib/firebase-admin";
import { getSessionUser } from "@/lib/auth/server";
import { ScoringPage } from "./scoring-page";

interface Props {
  params: Promise<{ eventId: string; participantId: string }>;
}

export default async function RatePage({ params }: Props) {
  const { eventId, participantId } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/score/${eventId}/rate/${participantId}`);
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

  const participantDoc = await adminDb
    .collection("events")
    .doc(eventId)
    .collection("participants")
    .doc(participantId)
    .get();
  if (!participantDoc.exists) notFound();

  const eventData = eventDoc.data()!;
  const participant = participantDoc.data()!;

  return (
    <ScoringPage
      eventId={eventDoc.id}
      eventName={eventData.name as string}
      participantId={participantId}
      participantName={participant.name as string}
      projectTitle={(participant.projectTitle as string) || ""}
      grade={(participant.grade as string) || ""}
      type={(participant.type as string) || "individual"}
      members={(participant.members as string[]) || []}
      location={participant.location as number | undefined}
      table={participant.table as number | undefined}
    />
  );
}
