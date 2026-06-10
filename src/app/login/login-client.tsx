"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  GoogleAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
  type ConfirmationResult,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { AppHeader } from "@/components/app-header";

// Format raw input as a US phone number: 555-123-4567 (digits only).
function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 10);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
}

export function LoginClient({ next }: { next?: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<"google" | "phone">("google");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const confirmationRef = useRef<ConfirmationResult | null>(null);
  const recaptchaContainerRef = useRef<HTMLDivElement>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    return () => {
      recaptchaRef.current?.clear();
      recaptchaRef.current = null;
    };
  }, []);

  async function exchangeIdToken(idToken: string) {
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Sign-in failed");
    }
    const data: { redirectTo: string } = await res.json();
    router.replace(next || data.redirectTo);
    router.refresh();
  }

  async function handleGoogle() {
    setError("");
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const idToken = await result.user.getIdToken();
      await exchangeIdToken(idToken);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign-in failed");
      setLoading(false);
    }
  }

  function ensureRecaptcha() {
    if (recaptchaRef.current) return recaptchaRef.current;
    if (!recaptchaContainerRef.current) {
      throw new Error("reCAPTCHA container not mounted");
    }
    recaptchaRef.current = new RecaptchaVerifier(auth, recaptchaContainerRef.current, {
      size: "invisible",
    });
    return recaptchaRef.current;
  }

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const digits = phone.replace(/\D/g, "");
    if (digits.length !== 10) {
      setError("Enter a 10-digit phone number, e.g. 555-123-4567");
      return;
    }
    const e164 = `+1${digits}`;
    setLoading(true);
    try {
      const verifier = ensureRecaptcha();
      confirmationRef.current = await signInWithPhoneNumber(auth, e164, verifier);
    } catch (e) {
      recaptchaRef.current?.clear();
      recaptchaRef.current = null;
      setError(e instanceof Error ? e.message : "Could not send code");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!confirmationRef.current) {
      setError("Send a code first.");
      return;
    }
    setLoading(true);
    try {
      const result = await confirmationRef.current.confirm(code.trim());
      const idToken = await result.user.getIdToken();
      await exchangeIdToken(idToken);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invalid code");
      setLoading(false);
    }
  }

  const codeStep = !!confirmationRef.current;

  return (
    <div className="min-h-dvh bg-background flex flex-col">
      <AppHeader backLabel="Home" backHref="/" />

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-7">
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-bold tracking-tight">Sign in</h1>
            <p className="text-sm text-muted-foreground">
              Use Google or your phone number.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-muted">
            <button
              type="button"
              onClick={() => {
                setTab("google");
                setError("");
              }}
              className={`h-9 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                tab === "google" ? "bg-background shadow-sm" : "text-muted-foreground"
              }`}
            >
              Google
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("phone");
                setError("");
              }}
              className={`h-9 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                tab === "phone" ? "bg-background shadow-sm" : "text-muted-foreground"
              }`}
            >
              Phone
            </button>
          </div>

          {tab === "google" && (
            <Button
              type="button"
              onClick={handleGoogle}
              disabled={loading}
              className="w-full h-12 text-base cursor-pointer"
            >
              {loading ? "Signing in..." : "Continue with Google"}
            </Button>
          )}

          {tab === "phone" && !codeStep && (
            <form onSubmit={handleSendCode} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone number</Label>
                <Input
                  id="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="555-123-4567"
                  value={phone}
                  onChange={(e) => setPhone(formatPhone(e.target.value))}
                  maxLength={12}
                  required
                  className="h-12 text-base"
                />
                <p className="text-xs text-muted-foreground">
                  US numbers only. Standard SMS rates may apply.
                </p>
              </div>
              <Button
                type="submit"
                disabled={loading}
                className="w-full h-12 text-base cursor-pointer"
              >
                {loading ? "Sending..." : "Send code"}
              </Button>
            </form>
          )}

          {tab === "phone" && codeStep && (
            <form onSubmit={handleVerifyCode} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="code">Verification code</Label>
                <Input
                  id="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="123456"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  required
                  autoFocus
                  className="h-12 text-base tracking-widest"
                />
                <p className="text-xs text-muted-foreground">
                  Sent to {phone}.{" "}
                  <button
                    type="button"
                    className="underline"
                    onClick={() => {
                      confirmationRef.current = null;
                      setCode("");
                    }}
                  >
                    Use a different number
                  </button>
                </p>
              </div>
              <Button
                type="submit"
                disabled={loading || code.length < 6}
                className="w-full h-12 text-base cursor-pointer"
              >
                {loading ? "Verifying..." : "Verify"}
              </Button>
            </form>
          )}

          {error && <p className="text-sm text-destructive font-medium">{error}</p>}

          <div ref={recaptchaContainerRef} />
        </div>
      </div>
    </div>
  );
}
