"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { type Locale } from "@prisma/client";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { updateProfile } from "@/actions/profile.actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Dictionary } from "@/i18n";
import { LOCALE_LABELS, SUPPORTED_LOCALES, toPrismaLocale } from "@/i18n/config";
import { cn } from "@/lib/utils";
import { updateProfileSchema, type UpdateProfileInput } from "@/validators/profile.schema";

export interface ProfileFormProps {
  defaults: { name: string | null; phone: string | null; locale: Locale; email: string };
  dict: Dictionary["profile"];
}

/**
 * Name, phone and language.
 *
 * Validated against `updateProfileSchema` — the same schema the Server Action
 * enforces. The client copy exists only for instant feedback; the server never
 * trusts it, because a Server Action is a public endpoint that a form is merely
 * one way of calling.
 *
 * Email is displayed but not editable. Changing it would move the identity the
 * OAuth account and every magic link are bound to, which needs a verification
 * flow of its own rather than a text field.
 */
export function ProfileForm({ defaults, dict }: ProfileFormProps) {
  const form = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      name: defaults.name ?? "",
      phone: defaults.phone ?? "",
      locale: defaults.locale,
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await updateProfile(values);

    if (!result.ok) {
      for (const [field, messages] of Object.entries(result.error.fieldErrors ?? {})) {
        if (field in values && messages[0]) {
          form.setError(field as keyof UpdateProfileInput, { message: messages[0] });
        }
      }
      if (!result.error.fieldErrors) toast.error(result.error.message);
      return;
    }

    toast.success(dict.saved);
    // Re-seeds the form with what the server actually stored — the schema
    // normalises a phone number, so the field should show the stored form
    // rather than what was typed.
    form.reset({
      name: result.data.name ?? "",
      phone: result.data.phone ?? "",
      locale: result.data.locale,
    });
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>{dict.detailsTitle}</CardTitle>
        <CardDescription>{dict.description}</CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">{dict.emailLabel}</Label>
            <Input id="email" value={defaults.email} readOnly disabled />
            <p className="text-xs text-muted-foreground">{dict.emailLocked}</p>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="name">{dict.nameLabel}</Label>
            <Input
              id="name"
              autoComplete="name"
              placeholder={dict.namePlaceholder}
              aria-invalid={Boolean(form.formState.errors.name)}
              {...form.register("name")}
            />
            {form.formState.errors.name ? (
              <p role="alert" className="text-sm text-destructive">
                {form.formState.errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="phone">{dict.phoneLabel}</Label>
            <Input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder={dict.phonePlaceholder}
              aria-invalid={Boolean(form.formState.errors.phone)}
              {...form.register("phone")}
            />
            <p className="text-xs text-muted-foreground">{dict.phoneDescription}</p>
            {form.formState.errors.phone ? (
              <p role="alert" className="text-sm text-destructive">
                {form.formState.errors.phone.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="locale">{dict.localeLabel}</Label>
            <select
              id="locale"
              className={cn(
                "h-11 w-full rounded-xl border border-input bg-surface px-4 text-base md:text-sm",
                "shadow-subtle outline-none focus-visible:border-primary/40",
                "focus-visible:ring-[3px] focus-visible:ring-ring/20",
              )}
              {...form.register("locale")}
            >
              {/* Only locales with a complete dictionary are offered. Listing a
                  half-translated language would ship blank strings to whoever
                  picked it. */}
              {SUPPORTED_LOCALES.map((locale) => (
                <option key={locale} value={toPrismaLocale(locale)}>
                  {LOCALE_LABELS[locale]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Button type="submit" loading={form.formState.isSubmitting}>
              {dict.save}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
