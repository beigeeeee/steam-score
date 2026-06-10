import { adminDb } from "@/lib/firebase-admin";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { logoutAndRedirect } from "@/lib/actions/auth";
import { getSessionUid } from "@/lib/actions/auth";
import { DashboardClient } from "./dashboard-client";
import { AppHeader } from "@/components/app-header";

async function getAdminEvents() {
  const uid = await getSessionUid();
  if (!uid) return [];

  const snapshot = await adminDb
    .collection("events")
    .orderBy("createdAt", "desc")
    .get();

  const events = [];
  for (const doc of snapshot.docs) {
    const data = doc.data();
    const scoresSnap = await adminDb
      .collection("events")
      .doc(doc.id)
      .collection("scores")
      .get();
    const participantsSnap = await adminDb
      .collection("events")
      .doc(doc.id)
      .collection("participants")
      .get();

    events.push({
      id: doc.id,
      name: data.name as string,
      date: data.date as string,
      status: data.status as string,
      qrToken: data.qrToken as string,
      participantCount: participantsSnap.size,
      scoreCount: scoresSnap.size,
    });
  }
  return events;
}

export default async function DashboardPage() {
  const events = await getAdminEvents();

  async function handleLogout() {
    "use server";
    await logoutAndRedirect();
  }

  return (
    <div className="min-h-dvh bg-background flex flex-col">
      <AppHeader
        title="STEMScore"
        subtitle="Admin Dashboard"
        rightAction={
          <form action={handleLogout}>
            <button
              type="submit"
              className="text-sm text-primary font-medium cursor-pointer px-1 py-1 rounded-md hover:bg-primary/5 transition-colors"
            >
              Log out
            </button>
          </form>
        }
      />

      <div className="flex-1 p-5 max-w-3xl mx-auto w-full">
        <div className="flex items-end justify-between mb-6 gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Events</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {events.length === 0
                ? "Create your first event to get started"
                : `${events.length} event${events.length === 1 ? "" : "s"}`}
            </p>
          </div>
          <Link href="/admin/event/new" prefetch className="shrink-0">
            <Button
              size="default"
              className="cursor-pointer h-10 px-4 gap-1.5 shadow-sm shadow-primary/20 hover:shadow-md hover:shadow-primary/30 transition-all"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              <span className="font-semibold">New Event</span>
            </Button>
          </Link>
        </div>

        <DashboardClient events={events} />
      </div>
    </div>
  );
}
