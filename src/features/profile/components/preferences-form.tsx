"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { updatePreferences } from "@/actions/profile.actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Dictionary } from "@/i18n";
import type { UpdatePreferencesInput } from "@/validators/profile.schema";

export interface PreferencesFormProps {
  defaults: UpdatePreferencesInput;
  dict: Dictionary["profile"];
}

/**
 * Notification preferences.
 *
 * Three booleans, so no form library: `useState` plus a transition is less
 * machinery than a resolver and a schema round trip for data that cannot be
 * invalid. The Server Action still validates — it is a public endpoint — but
 * there is nothing here for a client-side validator to catch.
 */
export function PreferencesForm({ defaults, dict }: PreferencesFormProps) {
  const [values, setValues] = useState<UpdatePreferencesInput>(defaults);
  const [isSaving, startSaving] = useTransition();

  const toggles = [
    {
      key: "notifyByEmail",
      label: dict.notifyByEmail,
      description: dict.notifyByEmailDescription,
    },
    {
      key: "notifyInApp",
      label: dict.notifyInApp,
      description: dict.notifyInAppDescription,
    },
    {
      key: "marketingOptIn",
      label: dict.marketingOptIn,
      description: dict.marketingOptInDescription,
    },
  ] as const;

  function onSave() {
    startSaving(async () => {
      const result = await updatePreferences(values);

      if (!result.ok) {
        toast.error(result.error.message);
        return;
      }

      // Adopt what the server stored rather than what was clicked, so a
      // rejected change cannot leave the switches lying about the saved state.
      setValues({
        notifyByEmail: result.data.notifyByEmail,
        notifyInApp: result.data.notifyInApp,
        marketingOptIn: result.data.marketingOptIn,
      });
      toast.success(dict.saved);
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{dict.preferencesTitle}</CardTitle>
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        {toggles.map((toggle) => (
          <label key={toggle.key} className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              className="mt-1 size-4 shrink-0 rounded border-input accent-primary"
              checked={values[toggle.key]}
              disabled={isSaving}
              onChange={(event) =>
                setValues((previous) => ({ ...previous, [toggle.key]: event.target.checked }))
              }
            />
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-medium">{toggle.label}</span>
              <span className="text-sm text-muted-foreground">{toggle.description}</span>
            </span>
          </label>
        ))}

        <div>
          <Button onClick={onSave} loading={isSaving}>
            {dict.save}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
