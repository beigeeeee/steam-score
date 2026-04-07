import { adminDb } from "@/lib/firebase-admin";
import { notFound } from "next/navigation";
import { ScoringPage } from "./scoring-page";

interface Props {
  params: Promise<{ token: string; participantId: string }>;
}

export default async function RatePage({ params }: Props) {
  const { token, participantId } = await params;

  // Look up event by token
  const snapshot = await adminDb
    .collection("events")
    .where("qrToken", "==", token)
    .limit(1)
    .get();

  if (snapshot.empty) notFound();

  const eventDoc = snapshot.docs[0];
  const eventData = eventDoc.data();

  // Look up participant
  const participantDoc = await adminDb
    .collection("events")
    .doc(eventDoc.id)
    .collection("participants")
    .doc(participantId)
    .get();

  if (!participantDoc.exists) notFound();

  const participant = participantDoc.data()!;

  return (
    <ScoringPage
      eventId={eventDoc.id}
      eventName={eventData.name as string}
      token={token}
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
