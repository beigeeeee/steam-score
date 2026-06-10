"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { createJudgeInvite } from "@/lib/actions/invites";
import { toast } from "sonner";

export function InvitePanel({ eventId }: { eventId: string }) {
  const [judgeUrl, setJudgeUrl] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  async function handleCreateJudgeInvite() {
    setCreating(true);
    const result = await createJudgeInvite(eventId);
    setCreating(false);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    const url = `${window.location.origin}/invite/${result.token}`;
    setJudgeUrl(url);
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Judge invite link copied");
    } catch {
      toast.success("Judge invite link generated");
    }
  }

  return (
    <div className="rounded-xl border bg-card/40 p-4 mb-6 space-y-3">
      <div>
        <h2 className="text-sm font-semibold">Invite links</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Share with judges to give them scoring access. Generate a parent invite
          on each participant row.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleCreateJudgeInvite}
          disabled={creating}
          className="cursor-pointer"
        >
          {creating ? "Creating..." : "Generate judge invite"}
        </Button>
        {judgeUrl && (
          <code className="text-[11px] bg-muted px-2 py-1 rounded truncate flex-1 min-w-0">
            {judgeUrl}
          </code>
        )}
      </div>
    </div>
  );
}
