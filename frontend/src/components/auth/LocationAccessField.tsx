"use client";

import { CheckIcon, ChevronDownIcon, MapPinIcon } from "@/components/ui";
import { REGION_OPTIONS, REGISTER_COPY } from "@/data/auth.mock";
import { cn } from "@/lib/cn";
import { findNearestRegion, requestBrowserLocation } from "@/lib/location";
import type { LocationSelection } from "@/types/auth";

interface LocationAccessFieldProps {
  readonly value: LocationSelection;
  readonly onChange: (next: LocationSelection) => void;
}

export function LocationAccessField({
  value,
  onChange,
}: LocationAccessFieldProps) {
  const isRequesting = value.status === "requesting";
  const isGranted = value.status === "granted";

  async function handleRequestLocation() {
    onChange({
      ...value,
      status: "requesting",
      errorMessage: null,
    });

    try {
      const coords = await requestBrowserLocation();
      const nearest = findNearestRegion(coords.latitude, coords.longitude);

      onChange({
        status: "granted",
        region: nearest.value,
        latitude: coords.latitude,
        longitude: coords.longitude,
        detectedLabel: `${nearest.label} (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)})`,
        errorMessage: null,
      });
    } catch (error) {
      const code = error instanceof Error ? error.message : "UNAVAILABLE";

      if (code === "UNSUPPORTED") {
        onChange({
          ...value,
          status: "unsupported",
          errorMessage:
            "Browser tidak mendukung geolokasi. Silakan pilih wilayah secara manual.",
        });
        return;
      }

      if (code === "DENIED") {
        onChange({
          ...value,
          status: "denied",
          errorMessage:
            "Akses lokasi ditolak. Kamu tetap bisa memilih wilayah secara manual di bawah.",
        });
        return;
      }

      onChange({
        ...value,
        status: "denied",
        errorMessage:
          "Lokasi belum dapat dideteksi. Coba lagi atau pilih wilayah secara manual.",
      });
    }
  }

  return (
    <fieldset
      className={cn(
        "rounded-xl border p-4 transition-colors",
        isGranted
          ? "border-emerald-200 bg-emerald-50/70"
          : "border-brand-border bg-brand-soft/75",
      )}
    >
      <legend className="sr-only">{REGISTER_COPY.locationTitle}</legend>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className={cn(
              "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-surface",
              isGranted
                ? "border-emerald-200 text-emerald-600"
                : "border-brand-border/80 text-brand-primary",
            )}
          >
            {isGranted ? <CheckIcon className="h-4 w-4" /> : <MapPinIcon />}
          </span>

          <div>
            <p className="text-xs font-bold text-ink-primary">
              {REGISTER_COPY.locationTitle}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
              {REGISTER_COPY.locationDescription}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={isRequesting}
          onClick={handleRequestLocation}
          className={cn(
            "inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary",
            "disabled:cursor-not-allowed disabled:opacity-60",
            isGranted
              ? "border border-emerald-300 bg-surface text-emerald-700 hover:bg-emerald-50"
              : "bg-brand-primary text-white hover:bg-brand-primary-hover",
          )}
        >
          <MapPinIcon className="h-3.5 w-3.5" />
          <span>
            {isRequesting
              ? REGISTER_COPY.locationButtonLoading
              : isGranted
                ? REGISTER_COPY.locationButtonRetry
                : REGISTER_COPY.locationButtonIdle}
          </span>
        </button>
      </div>

      {isGranted && value.detectedLabel ? (
        <p
          role="status"
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-surface px-3 py-1.5 text-xs font-medium text-emerald-700 border border-emerald-200"
        >
          <CheckIcon className="h-3.5 w-3.5 text-emerald-600" />
          <span>Lokasi terdeteksi: {value.detectedLabel}</span>
        </p>
      ) : null}

      {value.errorMessage ? (
        <p
          role="alert"
          className="mt-2.5 text-xs font-medium text-amber-800"
        >
          {value.errorMessage}
        </p>
      ) : null}

      <div className="mt-3 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
        <label
          htmlFor="register-manual-region"
          className="text-[11px] font-medium text-ink-secondary"
        >
          {REGISTER_COPY.manualRegionLabel}
        </label>

        <div className="relative w-full sm:w-48">
          <select
            id="register-manual-region"
            value={value.region}
            onChange={(event) =>
              onChange({
                ...value,
                region: event.target.value,
              })
            }
            className="h-9 w-full cursor-pointer appearance-none rounded-lg border border-border-subtle bg-surface pl-3 pr-8 text-xs font-semibold text-ink-primary transition-colors hover:border-brand-primary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/15"
          >
            {REGION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted" />
        </div>
      </div>
    </fieldset>
  );
}
