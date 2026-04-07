import { adminDb } from "@/lib/firebase-admin";
import { notFound } from "next/navigation";
import { aggregateScores, type Score } from "@/lib/aggregate";
import { ScoreCardView } from "./score-card-view";

interface Props {
  params: Promise<{ eventId: string; participantId: string }>;
}

export default async function ScoreCardPage({ params }: Props) {
  const { eventId, participantId } = await params;

  const [eventDoc, participantDoc, scoresSnap] = await Promise.all([
    adminDb.collection("events").doc(eventId).get(),
    adminDb
      .collection("events")
      .doc(eventId)
      .collection("participants")
      .doc(participantId)
      .get(),
    adminDb
      .collection("events")
      .doc(eventId)
      .collection("scores")
      .where("participantId", "==", participantId)
      .get(),
  ]);

  if (!eventDoc.exists || !participantDoc.exists) notFound();

  const event = eventDoc.data()!;
  const participant = participantDoc.data()!;
  const scores = scoresSnap.docs.map((d) => d.data() as Score);
  const aggregated = aggregateScores(scores);
  const stats = aggregated.get(participantId);

  // Build per-judge breakdown
  const judgeScores = scores
    .filter((s) => !s.noShow)
    .map((s) => ({
      judgeName: s.judgeName,
      creativity: s.creativity,
      thoroughness: s.thoroughness,
      clarity: s.clarity,
      studentIndependence: s.studentIndependence,
      total: s.total,
      feedback: s.feedback || "",
    }));

  return (
    <ScoreCardView
      eventName={event.name as string}
      eventDate={event.date as string}
      participantName={participant.name as string}
      projectTitle={participant.projectTitle as string}
      judgeScores={judgeScores}
      stats={
        stats
          ? {
              avgCreativity: stats.avgCreativity,
              avgThoroughness: stats.avgThoroughness,
              avgClarity: stats.avgClarity,
              avgStudentIndependence: stats.avgStudentIndependence,
              avgTotal: stats.avgTotal,
              judgeCount: stats.judgeCount,
              feedbacks: stats.feedbacks,
            }
          : null
      }
    />
  );
}
