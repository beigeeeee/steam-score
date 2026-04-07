"use client";

import { motion } from "framer-motion";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from "recharts";
import { BlurFade } from "@/components/reactbits/blur-fade";
import { CountUp } from "@/components/reactbits/count-up";
import { AppHeader } from "@/components/app-header";
import { cn } from "@/lib/utils";
import { getScoreLevel, RIBBONS, assignRibbon } from "@/lib/schemas";

interface Stats {
  avgCreativity: number;
  avgThoroughness: number;
  avgClarity: number;
  avgStudentIndependence: number;
  avgTotal: number;
  judgeCount: number;
  feedbacks: { judgeName: string; text: string }[];
}

interface JudgeScore {
  judgeName: string;
  creativity: number;
  thoroughness: number;
  clarity: number;
  studentIndependence: number;
  total: number;
  feedback: string;
}

interface Props {
  eventName: string;
  eventDate: string;
  participantName: string;
  projectTitle: string;
  judgeScores?: JudgeScore[];
  stats: Stats | null;
}

export function ScoreCardView({
  eventName,
  eventDate,
  participantName,
  projectTitle,
  judgeScores = [],
  stats,
}: Props) {
  if (!stats) {
    return (
      <div className="min-h-dvh bg-background flex flex-col">
        <AppHeader title={participantName} backLabel="Back" />
        <div className="flex-1 flex items-center justify-center p-6">
        <BlurFade>
          <div className="text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mx-auto">
              <svg className="w-7 h-7 text-muted-foreground" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-lg font-medium">No scores yet</p>
            <p className="text-sm text-muted-foreground max-w-[240px] mx-auto">
              Scores for {participantName} will appear here once judges submit their evaluations.
            </p>
          </div>
        </BlurFade>
        </div>
      </div>
    );
  }

  const radarData = [
    { category: "Creativity", score: stats.avgCreativity, fullMark: 5 },
    { category: "Thoroughness", score: stats.avgThoroughness, fullMark: 5 },
    { category: "Clarity", score: stats.avgClarity, fullMark: 5 },
    { category: "Independence", score: stats.avgStudentIndependence, fullMark: 5 },
  ];

  return (
    <div className="min-h-dvh bg-background relative overflow-hidden flex flex-col">
      <AppHeader title={participantName} subtitle={eventName} backLabel="Back" />

      {/* Subtle top gradient */}
      <div className="absolute top-0 inset-x-0 h-64 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.06),transparent_70%)]" />

      <div className="flex-1 p-6 max-w-md mx-auto relative z-10 w-full">
        {/* Header */}
        <BlurFade delay={0.1}>
          <div className="text-center mb-2">
            <p className="text-[11px] uppercase tracking-widest text-muted-foreground font-medium">
              {eventName}
            </p>
            <h1 className="text-2xl font-bold mt-2 tracking-tight text-balance">
              {participantName}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">{projectTitle}</p>
          </div>
        </BlurFade>

        {/* Radar Chart */}
        <BlurFade delay={0.2}>
          <div className="h-60 mb-2">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="70%">
                <PolarGrid stroke="hsl(var(--border))" strokeDasharray="3 3" />
                <PolarAngleAxis
                  dataKey="category"
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))", fontWeight: 500 }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 5]}
                  tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }}
                  axisLine={false}
                />
                <Radar
                  dataKey="score"
                  stroke="hsl(var(--primary))"
                  fill="hsl(var(--primary))"
                  fillOpacity={0.12}
                  strokeWidth={2}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </BlurFade>

        {/* Category Scores */}
        <BlurFade delay={0.3}>
          <div className="grid grid-cols-4 gap-2 text-center mb-8">
            {radarData.map((d, i) => (
              <motion.div
                key={d.category}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + i * 0.08 }}
                className="bg-muted/50 rounded-xl p-3"
              >
                <div className={cn(
                  "text-xl font-bold tabular-nums",
                  d.score >= 4 ? "text-primary" : d.score >= 3 ? "text-foreground" : "text-orange-500"
                )}>
                  <CountUp value={d.score} duration={1 + i * 0.2} />
                </div>
                <div className="text-[10px] text-muted-foreground leading-tight mt-0.5 font-medium">
                  {d.category}
                </div>
                <div className={cn(
                  "text-[9px] font-medium mt-0.5",
                  d.score >= 4 ? "text-primary/70" : d.score >= 3 ? "text-muted-foreground" : "text-orange-400"
                )}>
                  {getScoreLevel(Math.round(d.score))}
                </div>
              </motion.div>
            ))}
          </div>
        </BlurFade>

        {/* Feedback Quotes */}
        {stats.feedbacks.length > 0 && (
          <BlurFade delay={0.5}>
            <div className="space-y-4 mb-8">
              <h2 className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">
                Judge Feedback
              </h2>
              {stats.feedbacks.map((f, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.6 + i * 0.1 }}
                  className="space-y-1"
                >
                  <blockquote className="border-l-2 border-primary/30 pl-3 text-sm text-foreground/80 italic leading-relaxed">
                    &ldquo;{f.text}&rdquo;
                  </blockquote>
                  <p className="text-[11px] text-muted-foreground text-right font-medium">
                    — {f.judgeName}
                  </p>
                </motion.div>
              ))}
            </div>
          </BlurFade>
        )}

        {/* Judge Breakdown */}
        {judgeScores.length > 0 && (
          <BlurFade delay={0.65}>
            <div className="space-y-3 mb-8">
              <h2 className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">
                Judges ({judgeScores.length})
              </h2>
              {judgeScores.map((j, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.7 + i * 0.08 }}
                  className="border rounded-xl p-3 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold">
                        {j.judgeName.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-sm font-medium">{j.judgeName}</span>
                    </div>
                    <span className="text-sm font-bold tabular-nums">{j.total}/20</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1 text-center">
                    {[
                      { label: "Cre", value: j.creativity },
                      { label: "Thor", value: j.thoroughness },
                      { label: "Cla", value: j.clarity },
                      { label: "Ind", value: j.studentIndependence },
                    ].map((cat) => (
                      <div key={cat.label} className={cn(
                        "py-1 rounded text-xs tabular-nums",
                        cat.value >= 4 ? "bg-emerald-50 text-emerald-700" :
                        cat.value === 3 ? "bg-amber-50 text-amber-700" :
                        "bg-red-50 text-red-600"
                      )}>
                        <span className="font-semibold">{cat.value}</span>
                        <span className="text-[9px] text-muted-foreground ml-0.5">{cat.label}</span>
                      </div>
                    ))}
                  </div>
                  {j.feedback && (
                    <p className="text-xs text-muted-foreground italic">&ldquo;{j.feedback}&rdquo;</p>
                  )}
                </motion.div>
              ))}
            </div>
          </BlurFade>
        )}

        {/* Total Score + Ribbon */}
        <BlurFade delay={0.7}>
          {(() => {
            const ribbonType = assignRibbon(stats.avgTotal);
            const ribbon = RIBBONS[ribbonType];
            return (
              <div className="text-center py-6 bg-muted/30 rounded-2xl">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 200, damping: 12, delay: 1.0 }}
                  className={cn("inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-semibold mb-3", ribbon.bg, ribbon.color)}
                >
                  <span className="text-lg">{ribbon.emoji}</span>
                  <span>{ribbon.label}</span>
                </motion.div>
                <div className="inline-flex items-baseline gap-0.5">
                  <span className="text-5xl font-bold tabular-nums text-primary">
                    <CountUp value={stats.avgTotal} duration={1.5} />
                  </span>
                  <span className="text-lg text-muted-foreground font-medium">/20</span>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Average across {stats.judgeCount} judge
                  {stats.judgeCount !== 1 ? "s" : ""}
                </p>
              </div>
            );
          })()}
        </BlurFade>

        {/* Share button */}
        <BlurFade delay={0.8}>
          <div className="flex justify-center mt-6">
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                if (typeof navigator !== "undefined" && navigator.share) {
                  navigator.share({
                    title: `${participantName} - ${eventName}`,
                    text: `${participantName} scored ${stats.avgTotal.toFixed(1)}/20 at ${eventName}!`,
                    url: window.location.href,
                  });
                } else {
                  navigator.clipboard.writeText(window.location.href);
                  alert("Link copied to clipboard!");
                }
              }}
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground bg-muted hover:bg-muted/70 px-5 py-2.5 rounded-full transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
              </svg>
              Share Score Card
            </motion.button>
          </div>
        </BlurFade>

        {/* Footer */}
        <p className="text-[10px] text-center text-muted-foreground mt-8 pb-6">
          {eventName} · {eventDate}
        </p>
      </div>
    </div>
  );
}
