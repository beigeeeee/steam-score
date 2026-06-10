import { redirect } from "next/navigation";
import Link from "next/link";
import { getSessionUser } from "@/lib/auth/server";
import { redeemInvite } from "@/lib/actions/invites";
import { AppHeader } from "@/components/app-header";
import { Button } from "@/components/ui/button";

interface Props {
  params: Promise<{ token: string }>;
}

export default async function InvitePage({ params }: Props) {
  const { token } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/invite/${token}`);

  const result = await redeemInvite(token);
  if (result.ok) {
    redirect(result.redirectTo);
  }

  return (
    <div className="min-h-dvh bg-background flex flex-col">
      <AppHeader backLabel="Home" backHref="/" />
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-5 text-center">
          <h1 className="text-xl font-semibold">Invite couldn&apos;t be redeemed</h1>
          <p className="text-sm text-muted-foreground">{result.error}</p>
          <Link href="/">
            <Button variant="outline" className="cursor-pointer">
              Back home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
