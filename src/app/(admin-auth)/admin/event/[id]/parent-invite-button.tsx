"use client";

import { useState } from "react";
import { createParentInvite } from "@/lib/actions/invites";
import { toast } from "sonner";

export function ParentInviteButton({
  eventId,
  participantId,
  participantName,
}: {
  eventId: string;
  participantId: string;
  participantName: string;
}) {
  const [pending, setPending] = useState(false);

  async function handleClick(e: React.MouseEvent) {
    e.stopPropagation();
    if (pending) return;
    setPending(true);
    const result = await createParentInvite(eventId, participantId);
    setPending(false);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    const url = `${window.location.origin}/invite/${result.token}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success(`Parent invite for ${participantName} copied`);
    } catch {
      toast(`Parent invite link: ${url}`);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer disabled:opacity-50"
      aria-label={`Copy parent invite link for ${participantName}`}
      title="Copy parent invite link"
    >
      <svg
        className="w-4 h-4"
        fill="none"
        viewBox="0 0 24 24"
        strokeWidth={2}
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244"
        />
      </svg>
    </button>
  );
}
