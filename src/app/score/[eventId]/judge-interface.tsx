"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { BlurFade } from "@/components/reactbits/blur-fade";
import { SplitText } from "@/components/reactbits/split-text";
import { CountUp } from "@/components/reactbits/count-up";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { ParticipantCard } from "@/components/participant-card";
import { RubricModal } from "@/components/rubric-modal";
import { useScores } from "@/hooks/use-scores";

interface Event {
  id: string;
  name: string;
  date: string;
  participants: {
    id: string;
    name: string;
    projectTitle: string;
    grade?: string;
    type?: string;
    members?: string[];
    table?: number;
    location?: number;
  }[];
}

export function JudgeInterface({
  event,
  judgeUid,
  judgeName,
}: {
  event: Event;
  judgeUid: string;
  judgeName: string;
}) {
  const router = useRouter();
  const [rubricAcknowledged, setRubricAcknowledged] = useState(false);
  const [search, setSearch] = useState("");

  const { scores, error: scoreError } = useScores(event.id);

  useEffect(() => {
    const ack = localStorage.getItem(`rubric-ack-${event.id}`);
    if (ack) setRubricAcknowledged(true);
  }, [event.id]);

  const myScores = scores.filter((s) => s.judgeUid === judgeUid);
  const scoredIds = new Set(myScores.map((s) => s.participantId));
  const noShowIds = new Set(myScores.filter((s) => s.noShow).map((s) => s.participantId));

  const allScored =
    event.participants.length > 0 &&
    event.participants.every((p) => scoredIds.has(p.id));

  const progressPercent =
    event.participants.length > 0
      ? (scoredIds.size / event.participants.length) * 100
      : 0;

  if (allScored) {
    return (
      <div className="min-h-dvh bg-background flex flex-col">
        <AppHeader title="Complete" backLabel="Done" backHref="/judge" />
        <div className="flex-1 flex items-center justify-center px-6 pb-6">
          <div className="text-center space-y-5">
            <motion.div
              className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 12 }}
            >
              <svg
                className="w-10 h-10 text-primary"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
              >
                <motion.path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.6, delay: 0.3 }}
                />
              </svg>
            </motion.div>
            <BlurFade delay={0.4}>
              <h2 className="text-xl font-semibold">
                <SplitText text="All scored!" delay={0.5} className="text-xl font-semibold" />
              </h2>
            </BlurFade>
            <BlurFade delay={0.8}>
              <p className="text-muted-foreground text-sm max-w-[240px] mx-auto">
                Thank you, {judgeName}. You&apos;ve scored all{" "}
                {event.participants.length} participants.
              </p>
            </BlurFade>
          </div>
        </div>
      </div>
    );
  }

  if (!rubricAcknowledged) {
    return (
      <RubricModal
        eventId={event.id}
        onAcknowledge={() => setRubricAcknowledged(true)}
      />
    );
  }

  return (
    <div className="min-h-dvh bg-background flex flex-col">
      <AppHeader
        title={event.name}
        backLabel="Events"
        backHref="/judge"
        rightAction={
          <span className="text-xs text-muted-foreground tabular-nums">
            {scoredIds.size}/{event.participants.length}
          </span>
        }
      />

      <div className="flex-1 p-5 max-w-md mx-auto w-full">
        <BlurFade delay={0.05}>
          <div className="space-y-0.5 mb-4">
            <h2 className="text-lg font-semibold leading-tight">Hi, {judgeName} 👋</h2>
          </div>
        </BlurFade>

        <BlurFade delay={0.1}>
          <div className="flex items-center gap-3 mb-5">
            <div className="flex-1">
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold tabular-nums text-primary">
                  <CountUp value={scoredIds.size} duration={0.6} decimals={0} />
                </span>
                <span className="text-sm text-muted-foreground">
                  of {event.participants.length} scored
                </span>
              </div>
              <div className="h-2 bg-muted rounded-full mt-2 overflow-hidden">
                <motion.div
                  className="h-full bg-primary rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ type: "spring", stiffness: 100, damping: 15 }}
                />
              </div>
            </div>
            <motion.div
              key={scoredIds.size}
              initial={{ scale: 1.4 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 15 }}
              className="text-xs font-semibold text-primary bg-primary/10 px-2.5 py-1 rounded-full tabular-nums"
            >
              {Math.round(progressPercent)}%
            </motion.div>
          </div>
        </BlurFade>

        {event.participants.length > 5 && (
          <div className="mb-4">
            <Input
              placeholder="Search by name, project, or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10"
            />
          </div>
        )}

        {scoreError && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="bg-orange-50 text-orange-700 text-sm p-3 rounded-lg mb-4"
          >
            {scoreError}
          </motion.div>
        )}

        {event.participants.length === 0 ? (
          <BlurFade delay={0.2}>
            <div className="text-center py-16">
              <p className="text-sm text-muted-foreground">No participants added yet.</p>
              <p className="text-xs text-muted-foreground mt-1">Check back soon.</p>
            </div>
          </BlurFade>
        ) : (
          <div className="space-y-2">
            <AnimatePresence>
              {event.participants
                .filter((p) => {
                  if (!search.trim()) return true;
                  const q = search.toLowerCase();
                  return (
                    p.name.toLowerCase().includes(q) ||
                    (p.projectTitle || "").toLowerCase().includes(q) ||
                    (p.members || []).some((m) => m.toLowerCase().includes(q)) ||
                    (p.location && String(p.location).includes(q)) ||
                    (p.table && String(p.table).includes(q)) ||
                    (p.grade || "").toLowerCase().includes(q)
                  );
                })
                .map((p, i) => (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: 0.15 + i * 0.04 }}
                  >
                    <ParticipantCard
                      name={p.name}
                      projectTitle={p.projectTitle}
                      grade={p.grade}
                      type={p.type}
                      members={p.members}
                      table={p.table}
                      location={p.location}
                      scored={scoredIds.has(p.id)}
                      noShow={noShowIds.has(p.id)}
                      onClick={() => router.push(`/score/${event.id}/rate/${p.id}`)}
                    />
                  </motion.div>
                ))}
            </AnimatePresence>
          </div>
        )}

        <BlurFade delay={0.15 + event.participants.length * 0.04 + 0.1}>
          <p className="text-xs text-center text-muted-foreground mt-6">
            Tap a participant to score them
          </p>
        </BlurFade>
      </div>
    </div>
  );
}
