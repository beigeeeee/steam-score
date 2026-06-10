import { redirect } from "next/navigation";
import Link from "next/link";
import { adminDb } from "@/lib/firebase-admin";
import { getSessionUser } from "@/lib/auth/server";
import { logoutAndRedirect } from "@/lib/actions/auth";
import { AppHeader } from "@/components/app-header";
import { landingPathForRole } from "@/lib/auth/roles";

type Kid = {
  participantId: string;
  eventId: string;
  name: string;
  projectTitle: string;
  eventName: string;
  eventDate: string;
};

async function getMyKids(uid: string): Promise<Kid[]> {
  const snap = await adminDb
    .collectionGroup("participants")
    .where("parentUid", "==", uid)
    .get();

  const eventIds = Array.from(
    new Set(snap.docs.map((d) => d.ref.parent.parent!.id)),
  );
  const eventDocs = await Promise.all(
    eventIds.map((id) => adminDb.collection("events").doc(id).get()),
  );
  const eventsById = new Map(
    eventDocs
      .filter((d) => d.exists)
      .map((d) => [d.id, d.data()!] as const),
  );

  return snap.docs
    .map((d) => {
      const eventId = d.ref.parent.parent!.id;
      const event = eventsById.get(eventId);
      if (!event) return null;
      const data = d.data();
      return {
        participantId: d.id,
        eventId,
        name: data.name as string,
        projectTitle: (data.projectTitle as string) || "",
        eventName: event.name as string,
        eventDate: event.date as string,
      };
    })
    .filter((k): k is Kid => k !== null);
}

export default async function ParentDashboard() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/parent");
  if (user.role !== "parent") redirect(landingPathForRole(user.role));

  const kids = await getMyKids(user.uid);

  async function handleLogout() {
    "use server";
    await logoutAndRedirect();
  }

  return (
    <div className="min-h-dvh bg-background flex flex-col">
      <AppHeader
        title="STEMScore"
        subtitle="Parent"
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

      <div className="flex-1 p-5 max-w-2xl mx-auto w-full">
        <div className="mb-6">
          <h2 className="text-xl font-bold tracking-tight">Your students</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {kids.length === 0
              ? "We don't see any students linked to your account. Ask the organizer to add you, or use an invite link."
              : `${kids.length} student${kids.length === 1 ? "" : "s"} competing`}
          </p>
        </div>

        {kids.length > 0 && (
          <div className="space-y-2">
            {kids.map((kid) => (
              <Link
                key={`${kid.eventId}_${kid.participantId}`}
                href={`/card/${kid.eventId}/${kid.participantId}`}
                prefetch
                className="block p-4 rounded-xl border bg-card hover:bg-muted/40 transition-colors"
              >
                <p className="font-medium">{kid.name}</p>
                {kid.projectTitle && (
                  <p className="text-xs text-muted-foreground mt-0.5">{kid.projectTitle}</p>
                )}
                <p className="text-xs text-muted-foreground mt-1">
                  {kid.eventName} · {kid.eventDate}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
