"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AppHeader } from "@/components/app-header";
import { ScoreInput } from "@/components/score-input";
import { BlurFade } from "@/components/reactbits/blur-fade";
import { Magnet } from "@/components/reactbits/magnet";
import { submitScore, markNoShow } from "@/lib/actions/scores";

interface ScoringPageProps {
  eventId: string;
  eventName: string;
  participantId: string;
  participantName: string;
  projectTitle: string;
  grade?: string;
  type?: string;
  members?: string[];
  location?: number;
  table?: number;
}

export function ScoringPage({
  eventId,
  participantId,
  participantName,
  projectTitle,
  grade,
  type,
  members,
  location,
  table,
}: ScoringPageProps) {
  const router = useRouter();
  const [creativity, setCreativity] = useState(3);
  const [thoroughness, setThoroughness] = useState(3);
  const [clarity, setClarity] = useState(3);
  const [studentIndependence, setStudentIndependence] = useState(3);
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const total = creativity + thoroughness + clarity + studentIndependence;

  function getScoreColor() {
    if (total >= 16) return "text-primary";
    if (total >= 12) return "text-foreground";
    return "text-muted-foreground";
  }

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);

    const result = await submitScore({
      eventId,
      participantId,
      creativity,
      thoroughness,
      clarity,
      studentIndependence,
      feedback: feedback || undefined,
    });

    setSubmitting(false);
    if (result.error) {
      setError(result.error);
      return;
    }

    setSuccess(true);
    setTimeout(() => router.push(`/score/${eventId}`), 1500);
  }

  async function handleNoShow() {
    setSubmitting(true);
    setError(null);
    const result = await markNoShow({ eventId, participantId });
    setSubmitting(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setSuccess(true);
    setTimeout(() => router.push(`/score/${eventId}`), 1200);
  }

  return (
    <div className="min-h-dvh bg-background flex flex-col">
      <AppHeader
        title="Score"
        subtitle={participantName}
        backLabel="Back"
        backHref={`/score/${eventId}`}
      />

      <AnimatePresence mode="wait">
        {success ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex-1 flex flex-col items-center justify-center gap-4 p-6"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 15, delay: 0.1 }}
              className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center"
            >
              <svg
                className="w-8 h-8 text-primary"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2.5}
                stroke="currentColor"
              >
                <motion.path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4.5 12.75l6 6 9-13.5"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.4, delay: 0.3 }}
                />
              </svg>
            </motion.div>
            <p className="text-lg font-medium">Score submitted!</p>
            <p className="text-sm text-muted-foreground">{total}/20</p>
          </motion.div>
        ) : (
          <motion.div
            key="form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 overflow-y-auto"
          >
            <div className="p-5 max-w-lg mx-auto w-full space-y-6">
              <BlurFade delay={0.05}>
                <div className="bg-muted/30 rounded-xl p-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-semibold">{participantName}</h2>
                    {type === "team" && (
                      <span className="text-[10px] font-medium bg-primary/10 text-primary px-1.5 py-0.5 rounded">
                        Team
                      </span>
                    )}
                    {grade && (
                      <span className="text-[10px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded">
                        Grade {grade}
                      </span>
                    )}
                  </div>
                  {projectTitle && (
                    <p className="text-sm text-muted-foreground mt-0.5">{projectTitle}</p>
                  )}
                  {type === "team" && members && members.length > 0 && (
                    <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                      {members.map((m, i) => (
                        <span
                          key={i}
                          className="text-[10px] bg-primary/5 text-primary/70 px-2 py-0.5 rounded-full"
                        >
                          {m}
                        </span>
                      ))}
                    </div>
                  )}
                  {(location || table) && (
                    <div className="flex items-center gap-2 mt-2">
                      {location && (
                        <span className="text-[10px] text-muted-foreground/70 bg-muted/50 px-1.5 py-0.5 rounded">
                          Loc {location}
                        </span>
                      )}
                      {table && (
                        <span className="text-[10px] text-muted-foreground/70 bg-muted/50 px-1.5 py-0.5 rounded">
                          Table {table}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </BlurFade>

              {[
                { label: "Creativity", value: creativity, set: setCreativity },
                { label: "Thoroughness", value: thoroughness, set: setThoroughness },
                { label: "Clarity", value: clarity, set: setClarity },
                { label: "Student Independence", value: studentIndependence, set: setStudentIndependence },
              ].map((cat, i) => (
                <BlurFade key={cat.label} delay={0.1 + i * 0.06}>
                  <ScoreInput label={cat.label} value={cat.value} onChange={cat.set} />
                </BlurFade>
              ))}

              <BlurFade delay={0.35}>
                <div className="space-y-2">
                  <Label htmlFor="feedback">Feedback (optional)</Label>
                  <Textarea
                    id="feedback"
                    placeholder="What stood out? Any suggestions for improvement?"
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    maxLength={500}
                    rows={3}
                    className="resize-none"
                  />
                  <p className="text-xs text-muted-foreground text-right tabular-nums">
                    {feedback.length}/500
                  </p>
                </div>
              </BlurFade>

              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="bg-destructive/10 text-destructive text-sm p-3 rounded-lg flex items-center justify-between overflow-hidden"
                  >
                    <span>{error}</span>
                    <button
                      onClick={handleSubmit}
                      className="underline font-medium cursor-pointer ml-2 shrink-0"
                    >
                      Try again?
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="text-center py-2">
                <motion.span
                  key={total}
                  initial={{ scale: 1.3 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 400, damping: 15 }}
                  className={`text-3xl font-bold tabular-nums inline-block ${getScoreColor()}`}
                >
                  {total}
                </motion.span>
                <span className="text-base text-muted-foreground">/20</span>
              </div>

              <div className="space-y-3 pb-8">
                <Magnet strength={0.08}>
                  <Button
                    onClick={handleSubmit}
                    disabled={submitting}
                    className="w-full h-12 text-base cursor-pointer"
                  >
                    {submitting ? (
                      <span className="flex items-center gap-2">
                        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          />
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                          />
                        </svg>
                        Submitting...
                      </span>
                    ) : (
                      "Submit Score"
                    )}
                  </Button>
                </Magnet>

                <button
                  type="button"
                  onClick={handleNoShow}
                  disabled={submitting}
                  className="w-full h-10 text-sm font-medium text-orange-600 bg-orange-50 hover:bg-orange-100 rounded-xl transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
                    />
                  </svg>
                  Student Not Present (No Show)
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
