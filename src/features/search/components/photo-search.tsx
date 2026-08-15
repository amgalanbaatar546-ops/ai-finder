"use client";

import { ImagePlus, Sparkles, Trash2, Upload } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { analysePhoto } from "@/actions/search.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Dictionary } from "@/i18n";
// `@/providers/ai` is server-only — it resolves credentials. The shared
// contract lives in `types`, which is safe on both sides of the boundary.
import { SUPPORTED_IMAGE_MIME_TYPES, type SupportedImageMimeType } from "@/providers/ai/types";
import type { SearchResultDto } from "@/types/dto/search.dto";
import { formatFileSize } from "@/utils/format";

import { SearchResult } from "./search-result";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

/**
 * Above this, the photo is re-encoded before it is sent. Below it, the original
 * bytes go up untouched — re-encoding a small file costs quality and buys
 * nothing.
 */
const TARGET_IMAGE_BYTES = 2 * 1024 * 1024;

/**
 * Longest edge kept after downscaling. Generous on purpose: the prompt asks the
 * model to read barcodes and model numbers off the item, and those are the first
 * things to dissolve. Beyond this the tokens billed do not change and neither,
 * in practice, does the answer.
 */
const MAX_DIMENSION = 2048;
const JPEG_QUALITY = 0.85;

const ACCEPT = SUPPORTED_IMAGE_MIME_TYPES.join(",");

export interface PhotoSearchProps {
  dict: Dictionary["photoSearch"];
  validation: Dictionary["validation"];
  errors: Dictionary["errors"];
}

interface Selection {
  base64: string;
  mimeType: SupportedImageMimeType;
  previewUrl: string;
  sizeBytes: number;
  fileName: string;
}

/**
 * Photo → product identification.
 *
 * The file is read to base64 in the browser and sent as a plain string. A
 * Server Action can take `FormData`, but the payload goes straight into the
 * provider's `inline_data` field as base64 either way — reading it here means
 * one encoding step instead of decode-then-re-encode on the server, and it lets
 * the same string drive the preview.
 *
 * The preview uses the object URL rather than the base64 data URI: a data URI
 * for an 8 MB photo is an 11 MB string in the DOM, which is enough to make the
 * page visibly stutter on a mid-range phone — the device most of our customers
 * are on.
 */
export function PhotoSearch({ dict, validation, errors }: PhotoSearchProps) {
  const [selection, setSelection] = useState<Selection | null>(null);
  const [hint, setHint] = useState("");
  const [result, setResult] = useState<SearchResultDto | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [isAnalysing, startAnalysing] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const isBusy = isPreparing || isAnalysing;

  // Object URLs are held by the browser until explicitly released; without this
  // every re-selection leaks the previous image for the life of the tab.
  useEffect(() => {
    return () => {
      if (selection) URL.revokeObjectURL(selection.previewUrl);
    };
  }, [selection]);

  const selectFile = useCallback(
    async (file: File) => {
      if (!(SUPPORTED_IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) {
        toast.error(validation.imageUnsupportedType);
        return;
      }

      if (file.size > MAX_IMAGE_BYTES) {
        toast.error(validation.imageTooLarge);
        return;
      }

      setIsPreparing(true);

      try {
        // Done at selection rather than at submit so the preview and the size
        // beneath it describe the bytes that will actually be sent, and so the
        // analyse button stays instant.
        const compressed = await compressImage(file);
        const payload: Blob = compressed?.blob ?? file;
        const mimeType = compressed?.mimeType ?? (file.type as SupportedImageMimeType);
        const base64 = await readAsBase64(payload);

        setSelection((previous) => {
          if (previous) URL.revokeObjectURL(previous.previewUrl);
          return {
            base64,
            mimeType,
            previewUrl: URL.createObjectURL(payload),
            sizeBytes: payload.size,
            fileName: file.name,
          };
        });
        setResult(null);
      } catch {
        toast.error(validation.imageUnreadable);
      } finally {
        setIsPreparing(false);
      }
    },
    [validation],
  );

  function onSubmit() {
    if (!selection) return;

    startAnalysing(async () => {
      try {
        const response = await analysePhoto({
          imageBase64: selection.base64,
          mimeType: selection.mimeType,
          hint: hint.trim() || undefined,
        });

        if (!response.ok) {
          toast.error(response.error.message);
          return;
        }

        setResult(response.data);
      } catch {
        // `defineAction` converts every failure it can see into a result with
        // `ok: false`, so reaching this branch means the call never got that far
        // — the connection dropped, or the request body was refused before any
        // action code ran. Left unhandled, the rejection escapes the transition
        // and the button simply spins for ever, which is indistinguishable from
        // the feature being broken.
        toast.error(errors.requestFailed);
      }
    });
  }

  function reset() {
    if (selection) URL.revokeObjectURL(selection.previewUrl);
    setSelection(null);
    setResult(null);
    setHint("");
    if (inputRef.current) inputRef.current.value = "";
  }

  if (result) {
    return (
      <div className="flex flex-col gap-6">
        {/* Above the results rather than below them. On a desktop the comparison
            is long enough that a control parked at the bottom is off-screen for
            the whole time anybody would want it. */}
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={reset}>
            <ImagePlus className="size-4" />
            {dict.startOver}
          </Button>
        </div>

        <SearchResult
          result={result}
          dict={dict}
          // The object URL is still live: it is only revoked when the selection
          // changes or is cleared, neither of which has happened while a result
          // is on screen.
          photo={selection ? { url: selection.previewUrl, name: selection.fileName } : null}
        />
      </div>
    );
  }

  return (
    // Two columns from `lg`. The dropzone wants to be large — it is a drop
    // target, and a big one is easier to hit — while the hint field and the
    // submit button are small controls that were stretching to full width
    // underneath it and leaving the page looking like a phone screenshot.
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void selectFile(file);
        }}
      />

      {selection ? (
        <figure className="flex flex-col gap-3">
          <div className="overflow-hidden rounded-2xl border border-border bg-muted/30">
            {/* Not `next/image`: the source is a blob URL created moments ago in
                this browser, so there is nothing for the optimiser to fetch. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selection.previewUrl}
              alt={selection.fileName}
              className="mx-auto max-h-96 w-auto object-contain lg:max-h-128"
            />
          </div>
          <figcaption className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span className="truncate">{selection.fileName}</span>
            <span aria-hidden>·</span>
            <span>{formatFileSize(selection.sizeBytes)}</span>
            <span className="flex-1" />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => inputRef.current?.click()}
              disabled={isBusy}
            >
              {dict.changeImage}
            </Button>
            <Button variant="ghost" size="sm" onClick={reset} disabled={isBusy}>
              <Trash2 className="size-4" />
              {dict.removeImage}
            </Button>
          </figcaption>
        </figure>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setIsDragging(false);
            const file = event.dataTransfer.files[0];
            if (file) void selectFile(file);
          }}
          className={`flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-12 text-center transition-colors lg:min-h-96 ${
            isDragging
              ? "border-primary bg-primary/5"
              : "border-border hover:border-primary/50 hover:bg-muted/40"
          }`}
        >
          <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Upload className="size-5" />
          </span>
          <span className="font-medium">{dict.dropzoneTitle}</span>
          <span className="text-sm text-muted-foreground">{dict.dropzoneHint}</span>
        </button>
      )}

      {/* Sticky on desktop so the submit button stays reachable while a tall
          preview scrolls past it. `top-24` clears the fixed header plus the
          dashboard nav below it. */}
      <aside className="flex flex-col gap-6 lg:sticky lg:top-24">
        <div className="flex flex-col gap-2">
          <Label htmlFor="hint">{dict.hintLabel}</Label>
          <Input
            id="hint"
            value={hint}
            maxLength={200}
            placeholder={dict.hintPlaceholder}
            onChange={(event) => setHint(event.target.value)}
            disabled={isBusy}
          />
          <p className="text-xs text-muted-foreground">{dict.hintDescription}</p>
        </div>

        <div className="flex flex-col gap-2">
          <Button
            size="lg"
            className="w-full"
            onClick={onSubmit}
            disabled={!selection || isBusy}
            loading={isBusy}
          >
            {!isBusy ? <Sparkles className="size-4" /> : null}
            {isPreparing ? dict.preparing : isAnalysing ? dict.analysing : dict.submit}
          </Button>
          {isAnalysing ? (
            <p className="text-center text-xs text-muted-foreground">{dict.analysingHint}</p>
          ) : null}
        </div>
      </aside>
    </div>
  );
}

/**
 * Downscales a large photo before it leaves the browser.
 *
 * A photo straight off a phone camera is 4–12 MB, and every one of those bytes
 * is paid for twice over: base64 inflates the Server Action body by a third —
 * which is what used to push a large upload past the framework's body limit and
 * make it vanish without an error — and the model bills roughly the same eleven
 * hundred tokens whether the image arrives at eight megapixels or two.
 *
 * Returns `null` whenever the original should be sent unchanged: it is already
 * small, the browser cannot decode it, or the re-encode came out bigger. HEIC is
 * the case that matters — Safari decodes it, Chrome and Firefox do not — and it
 * is a fallback rather than a failure, because the body limit has room for the
 * full-size file.
 */
async function compressImage(
  file: File,
): Promise<{ blob: Blob; mimeType: SupportedImageMimeType } | null> {
  if (file.size <= TARGET_IMAGE_BYTES) return null;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return null;
  }

  try {
    const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) return null;

    context.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY);
    });

    // Re-encoding an already-efficient file can easily make it larger. Keep
    // whichever is actually smaller rather than assuming the round trip helped.
    if (!blob || blob.size >= file.size) return null;

    return { blob, mimeType: "image/jpeg" };
  } finally {
    bitmap.close();
  }
}

/**
 * `FileReader` yields a `data:` URI; the provider wants the payload only.
 * Splitting on the first comma is exact — the prefix cannot contain one.
 */
function readAsBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      resolve(result.slice(result.indexOf(",") + 1));
    };
    reader.onerror = () => reject(reader.error ?? new Error("Could not read the file"));
    reader.readAsDataURL(file);
  });
}
