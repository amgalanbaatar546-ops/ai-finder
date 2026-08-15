"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Mail } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { requestEmailSignIn, signInWithProvider } from "@/actions/auth.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { interpolate, type Dictionary } from "@/i18n";
import { emailSignInSchema, type EmailSignInInput } from "@/validators/auth.schema";

import { GitHubIcon, GoogleIcon } from "./provider-icons";

export interface SignInFormProps {
  callbackUrl: string;
  providers: { google: boolean; github: boolean };
  dict: Dictionary["auth"]["signIn"];
}

/**
 * Sign-in form.
 *
 * Validation runs against `emailSignInSchema` — the same schema the Server
 * Action enforces. The client copy exists purely to give instant feedback; the
 * server never trusts it, because a Server Action is a public endpoint that a
 * form is merely one way of calling.
 */
export function SignInForm({ callbackUrl, providers, dict }: SignInFormProps) {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [pendingProvider, setPendingProvider] = useState<"google" | "github" | null>(null);
  const [isRedirecting, startTransition] = useTransition();

  const form = useForm<EmailSignInInput>({
    resolver: zodResolver(emailSignInSchema),
    defaultValues: { email: "", callbackUrl },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await requestEmailSignIn(values);

    if (!result.ok) {
      // Field-level errors land on the field; everything else becomes a toast.
      const fieldErrors = result.error.fieldErrors;
      if (fieldErrors) {
        for (const [field, messages] of Object.entries(fieldErrors)) {
          if (field === "email" && messages[0]) {
            form.setError("email", { message: messages[0] });
          }
        }
      }

      if (!fieldErrors?.email) toast.error(result.error.message);
      return;
    }

    setSentTo(result.data.email);
  });

  function onProviderSignIn(provider: "google" | "github") {
    setPendingProvider(provider);
    startTransition(async () => {
      const result = await signInWithProvider(provider);
      // Success redirects and never returns; anything that comes back is a
      // failure worth surfacing.
      if (result && !result.ok) {
        toast.error(result.error.message);
        setPendingProvider(null);
      }
    });
  }

  if (sentTo) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-success/25 bg-success/5 p-8 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-success/15 text-success">
          <Mail className="size-5" />
        </span>
        <div className="flex flex-col gap-1.5">
          <h2 className="text-lg font-semibold tracking-tight">{dict.sentTitle}</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {interpolate(dict.sentDescription, { email: sentTo })}
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setSentTo(null)}>
          {dict.useAnotherEmail}
        </Button>
      </div>
    );
  }

  const anyProvider = providers.google || providers.github;

  return (
    <div className="flex flex-col gap-6">
      {anyProvider ? (
        <>
          <div className="flex flex-col gap-3">
            {providers.google ? (
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full justify-center"
                loading={pendingProvider === "google" && isRedirecting}
                disabled={pendingProvider !== null}
                onClick={() => onProviderSignIn("google")}
              >
                {pendingProvider !== "google" ? <GoogleIcon className="size-4" /> : null}
                {dict.google}
              </Button>
            ) : null}

            {providers.github ? (
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full justify-center"
                loading={pendingProvider === "github" && isRedirecting}
                disabled={pendingProvider !== null}
                onClick={() => onProviderSignIn("github")}
              >
                {pendingProvider !== "github" ? <GitHubIcon className="size-4" /> : null}
                {dict.github}
              </Button>
            ) : null}
          </div>

          <div className="relative flex items-center gap-4">
            <span className="h-px flex-1 bg-border" />
            <span className="text-xs tracking-wider text-muted-foreground uppercase">
              {dict.divider}
            </span>
            <span className="h-px flex-1 bg-border" />
          </div>
        </>
      ) : null}

      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">{dict.emailLabel}</Label>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder={dict.emailPlaceholder}
            aria-invalid={Boolean(form.formState.errors.email)}
            aria-describedby={form.formState.errors.email ? "email-error" : undefined}
            {...form.register("email")}
          />
          {form.formState.errors.email ? (
            <p id="email-error" role="alert" className="text-sm text-destructive">
              {form.formState.errors.email.message}
            </p>
          ) : null}
        </div>

        <Button type="submit" size="lg" loading={form.formState.isSubmitting} className="w-full">
          {dict.emailSubmit}
          {!form.formState.isSubmitting ? <ArrowRight className="size-4" /> : null}
        </Button>
      </form>
    </div>
  );
}
