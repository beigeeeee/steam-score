import { redirect } from "next/navigation";
import Link from "next/link";
import { adminDb } from "@/lib/firebase-admin";
import { getSessionUser } from "@/lib/auth/server";
import { logoutAndRedirect } from "@/lib/actions/auth";
import { AppHeader } from "@/components/app-header";
import { landingPathForRole } from "@/lib/auth/roles";

async function getMyJudgeEvents(uid: string) {
  const userSnap = await adminDb.collection("users").doc(uid).get();
  const eventIds = (userSnap.data()?.judgeEvents as string[] | undefined) || [];
  if (eventIds.length === 0) return [];

  const docs = await Promise.all(
    eventIds.map((id) => adminDb.collection("events").doc(id).get()),
  );
  return docs
    .filter((d) => d.exists)
    .map((d) => ({
      id: d.id,
      name: d.data()!.name as string,
      date: d.data()!.date as string,
    }));
}

export default async function JudgeDashboard() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/judge");
  if (user.role !== "judge") redirect(landingPathForRole(user.role));

  const events = await getMyJudgeEvents(user.uid);

  async function handleLogout() {
    "use server";
    await logoutAndRedirect();
  }

  return (
    <div className="min-h-dvh bg-background flex flex-col">
      <AppHeader
        title="STEMScore"
        subtitle="Judge"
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
          <h2 className="text-xl font-bold tracking-tight">Your events</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {events.length === 0
              ? "You haven't been assigned to an event yet. Ask the organizer for an invite link."
              : `${events.length} event${events.length === 1 ? "" : "s"} to score`}
          </p>
        </div>

        {events.length > 0 && (
          <div className="space-y-2">
            {events.map((e) => (
              <Link
                key={e.id}
                href={`/score/${e.id}`}
                prefetch
                className="block p-4 rounded-xl border bg-card hover:bg-muted/40 transition-colors"
              >
                <p className="font-medium">{e.name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{e.date}</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
