import type { ErrorCodeValue, FieldErrors } from "@/lib/errors";

/**
 * The return contract for every Server Action.
 *
 * Server Actions cannot reject usefully: a thrown error crosses the RSC
 * boundary as an opaque, digest-only message in production, which is correct
 * for security but useless for showing a user why their form failed. So every
 * action resolves with a discriminated union instead, and the client narrows on
 * `ok`. Genuine bugs still throw and hit the error boundary.
 */
export type ActionResult<TData = void> =
  | { ok: true; data: TData }
  | {
      ok: false;
      error: {
        code: ErrorCodeValue;
        message: string;
        /** Present for validation failures; maps directly onto form fields. */
        fieldErrors?: FieldErrors;
      };
    };

export function actionSuccess<TData>(data: TData): ActionResult<TData> {
  return { ok: true, data };
}

export function actionFailure(
  code: ErrorCodeValue,
  message: string,
  fieldErrors?: FieldErrors,
): ActionResult<never> {
  return { ok: false, error: { code, message, fieldErrors } };
}
