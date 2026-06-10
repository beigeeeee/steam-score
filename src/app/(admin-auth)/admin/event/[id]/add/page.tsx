"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { AppHeader } from "@/components/app-header";
import { BlurFade } from "@/components/reactbits/blur-fade";
import { Magnet } from "@/components/reactbits/magnet";
import { addParticipant } from "@/lib/actions/events";
import { toast } from "sonner";

const CATEGORIES = ["Science", "Technology", "Engineering", "Mathematics"];

type Errors = {
  name?: string;
  projectTitle?: string;
  grade?: string;
  members?: string;
  table?: string;
  location?: string;
  parentEmail?: string;
  categories?: string;
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="text-xs text-destructive mt-1 font-medium" role="alert">
      {message}
    </p>
  );
}

export default function AddParticipantPage() {
  const router = useRouter();
  const params = useParams();
  const eventId = params.id as string;

  const [isTeam, setIsTeam] = useState(false);
  const [members, setMembers] = useState(["", ""]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [needsOutlet, setNeedsOutlet] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  function clearError(field: keyof Errors) {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function toggleCategory(cat: string) {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
    clearError("categories");
  }

  function updateMember(index: number, value: string) {
    setMembers((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
    clearError("members");
  }

  function addMemberSlot() {
    if (members.length >= 4) return;
    setMembers((prev) => [...prev, ""]);
  }

  function removeMemberSlot(index: number) {
    if (members.length <= 1) return;
    setMembers((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(formData: FormData) {
    const nextErrors: Errors = {};

    const name = (formData.get("name") as string | null)?.trim() ?? "";
    const projectTitle = (formData.get("projectTitle") as string | null)?.trim() ?? "";
    const grade = (formData.get("grade") as string | null)?.trim() ?? "";
    const table = (formData.get("table") as string | null)?.trim() ?? "";
    const location = (formData.get("location") as string | null)?.trim() ?? "";
    const parentEmail = (formData.get("parentEmail") as string | null)?.trim() ?? "";

    if (!name) nextErrors.name = "Please fill out this field";
    if (!projectTitle) nextErrors.projectTitle = "Please fill out this field";
    if (!isTeam && !grade) nextErrors.grade = "Please fill out this field";
    if (!table) nextErrors.table = "Please fill out this field";
    if (!location) nextErrors.location = "Please fill out this field";

    if (!parentEmail) {
      nextErrors.parentEmail = "Please fill out this field";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parentEmail)) {
      nextErrors.parentEmail = "Please enter a valid email address";
    }

    if (selectedCategories.length === 0) {
      nextErrors.categories = "Please select at least one category";
    }

    let cleanMembers: string[] = [];
    if (isTeam) {
      cleanMembers = members.filter((m) => m.trim());
      if (cleanMembers.length === 0) {
        nextErrors.members = "Please add at least one team member";
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    if (isTeam) {
      formData.set("type", "team");
      formData.set("members", cleanMembers.join(","));
    } else {
      formData.set("type", "individual");
    }

    formData.set("needsOutlet", needsOutlet ? "true" : "false");
    formData.set("projectCategory", selectedCategories.join(", "));

    const result = await addParticipant(eventId, formData);

    if (result.error) {
      toast.error(result.error);
      setSubmitting(false);
      return;
    }

    toast.success(`${name} added`);
    router.push(`/admin/event/${eventId}`);
  }

  return (
    <div className="min-h-dvh bg-background flex flex-col">
      <AppHeader
        title="Add Participant"
        backLabel="Event"
        backHref={`/admin/event/${eventId}`}
      />

      <div className="flex-1 p-5 max-w-lg mx-auto w-full">
        {/* Type toggle */}
        <BlurFade delay={0.05}>
          <div className="flex gap-1 p-1 bg-muted rounded-lg mb-6 w-fit">
            <button
              type="button"
              onClick={() => {
                setIsTeam(false);
                clearError("members");
              }}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                !isTeam ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"
              }`}
            >
              Individual
            </button>
            <button
              type="button"
              onClick={() => {
                setIsTeam(true);
                clearError("grade");
              }}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                isTeam ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"
              }`}
            >
              Team (up to 4)
            </button>
          </div>
        </BlurFade>

        <form action={handleSubmit} noValidate className="space-y-5">
          {/* Name */}
          <BlurFade delay={0.1}>
            <div className="space-y-2">
              <Label htmlFor="name">{isTeam ? "Team Name" : "Name"}</Label>
              <Input
                id="name"
                name="name"
                placeholder={isTeam ? "e.g. Team Rocket" : "e.g. Sarah Chen"}
                autoFocus
                onChange={() => clearError("name")}
                aria-invalid={!!errors.name}
                className="h-12 text-base"
              />
              <FieldError message={errors.name} />
            </div>
          </BlurFade>

          {/* Project Title */}
          <BlurFade delay={0.15}>
            <div className="space-y-2">
              <Label htmlFor="projectTitle">Project Title</Label>
              <Input
                id="projectTitle"
                name="projectTitle"
                placeholder="e.g. Volcano Simulation"
                onChange={() => clearError("projectTitle")}
                aria-invalid={!!errors.projectTitle}
                className="h-12 text-base"
              />
              <FieldError message={errors.projectTitle} />
            </div>
          </BlurFade>

          {/* Grade (individuals only) */}
          <AnimatePresence>
            {!isTeam && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="space-y-2">
                  <Label htmlFor="grade">Grade</Label>
                  <Input
                    id="grade"
                    name="grade"
                    placeholder="e.g. 3rd"
                    onChange={() => clearError("grade")}
                    aria-invalid={!!errors.grade}
                    className="h-12 text-base"
                  />
                  <FieldError message={errors.grade} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Team members */}
          <AnimatePresence>
            {isTeam && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="space-y-3">
                  <Label>Team Members</Label>
                  {members.map((member, i) => (
                    <div key={i} className="flex gap-2">
                      <Input
                        value={member}
                        onChange={(e) => updateMember(i, e.target.value)}
                        placeholder={`Member ${i + 1} name`}
                        aria-invalid={!!errors.members}
                        className="h-11"
                      />
                      {members.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeMemberSlot(i)}
                          className="shrink-0 w-11 h-11 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      )}
                    </div>
                  ))}
                  <FieldError message={errors.members} />
                  {members.length < 4 && (
                    <button
                      type="button"
                      onClick={addMemberSlot}
                      className="text-sm text-primary font-medium cursor-pointer hover:underline"
                    >
                      + Add member
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Table + Location */}
          <BlurFade delay={0.2}>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="table">Table #</Label>
                <Input
                  id="table"
                  name="table"
                  type="number"
                  min={1}
                  placeholder="1"
                  onChange={() => clearError("table")}
                  aria-invalid={!!errors.table}
                  className="h-12 text-base"
                />
                <FieldError message={errors.table} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="location">Location #</Label>
                <Input
                  id="location"
                  name="location"
                  type="number"
                  min={1}
                  placeholder="1"
                  onChange={() => clearError("location")}
                  aria-invalid={!!errors.location}
                  className="h-12 text-base"
                />
                <FieldError message={errors.location} />
              </div>
            </div>
          </BlurFade>

          {/* Parent Email */}
          <BlurFade delay={0.25}>
            <div className="space-y-2">
              <Label htmlFor="parentEmail">Parent Email</Label>
              <Input
                id="parentEmail"
                name="parentEmail"
                type="email"
                placeholder="parent@email.com"
                onChange={() => clearError("parentEmail")}
                aria-invalid={!!errors.parentEmail}
                className="h-12 text-base"
              />
              <FieldError message={errors.parentEmail} />
            </div>
          </BlurFade>

          {/* Categories */}
          <BlurFade delay={0.3}>
            <div className="space-y-2">
              <Label>Project Categories</Label>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => {
                  const selected = selectedCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`px-3 py-1.5 text-sm rounded-full border transition-colors cursor-pointer ${
                        selected
                          ? "bg-primary text-primary-foreground border-primary"
                          : errors.categories
                          ? "bg-background text-muted-foreground border-destructive/60 hover:border-primary/50"
                          : "bg-background text-muted-foreground border-input hover:border-primary/50"
                      }`}
                    >
                      {selected && "✓ "}{cat}
                    </button>
                  );
                })}
              </div>
              <FieldError message={errors.categories} />
            </div>
          </BlurFade>

          {/* Outlet */}
          <BlurFade delay={0.35}>
            <div className="flex items-center gap-3 py-1">
              <input
                type="checkbox"
                id="needsOutlet"
                checked={needsOutlet}
                onChange={(e) => setNeedsOutlet(e.target.checked)}
                className="h-5 w-5 rounded border-input cursor-pointer accent-primary"
              />
              <Label htmlFor="needsOutlet" className="cursor-pointer text-sm">
                Needs electrical outlet
              </Label>
            </div>
          </BlurFade>

          {/* Spacer for fixed button */}
          <div className="h-20" />
        </form>
      </div>

      {/* Fixed submit button */}
      <div className="sticky bottom-0 bg-background/95 backdrop-blur-sm border-t px-5 py-4">
        <div className="max-w-lg mx-auto">
          <Magnet strength={0.08}>
            <Button
              onClick={() => {
                const form = document.querySelector("form");
                if (form) form.requestSubmit();
              }}
              disabled={submitting}
              className="w-full h-12 text-base cursor-pointer"
            >
              {submitting ? "Adding..." : isTeam ? "Add Team" : "Add Participant"}
            </Button>
          </Magnet>
        </div>
      </div>
    </div>
  );
}
