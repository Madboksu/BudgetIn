"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useLocale } from "@/components/preferences";
import {
  ArrowRightIcon,
  Button,
  ChevronDownIcon,
  CloseIcon,
  MapPinIcon,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import type { TranslationKey } from "@/lib/i18n";
import {
  budgetPlannerSchema,
  extractFieldErrors,
  type ApiRegion,
  type BudgetPlannerInput,
  type FieldErrors,
} from "@/lib/schemas";
import {
  BUDGET_PRESETS,
  PLANNER_PREFERENCES,
  SERVINGS_PRESETS,
  type BudgetPlanState,
  type PlannerPreferenceId,
} from "@/types/recipes";

interface BudgetPlannerModalProps {
  readonly isOpen: boolean;
  readonly initialPlan: BudgetPlanState;
  readonly regions: readonly ApiRegion[];
  readonly isLoadingRegions: boolean;
  readonly regionsError: string | null;
  readonly onRetryRegions: () => void;
  readonly onClose: () => void;
  readonly onApply: (plan: BudgetPlanState) => void;
}

function formatNumericInput(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "";
  return new Intl.NumberFormat("id-ID").format(Math.round(value));
}

function parseNumericInput(raw: string): number {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return 0;
  return Number.parseInt(digits, 10);
}

const PREF_LABEL_KEYS: Record<string, TranslationKey> = {
  "tanpa-daging": "recipes.prefTanpaDaging",
  "tanpa-pedas": "recipes.prefTanpaPedas",
  "cepat-dimasak": "recipes.prefCepatDimasak",
  "ramah-anak": "recipes.prefRamahAnak",
};

const SERVINGS_LABEL_KEYS: Record<string, TranslationKey> = {
  "1-2": "recipes.servings12",
  "3-4": "recipes.servings34",
  "5+": "recipes.servings5Plus",
};

export function BudgetPlannerModal({
  isOpen,
  initialPlan,
  regions,
  isLoadingRegions,
  regionsError,
  onRetryRegions,
  onClose,
  onApply,
}: BudgetPlannerModalProps) {
  const { t } = useLocale();
  const [budgetText, setBudgetText] = useState(
    formatNumericInput(initialPlan.budget),
  );
  const [servings, setServings] = useState(initialPlan.servings);
  const [regionId, setRegionId] = useState(initialPlan.regionId);
  const [preferences, setPreferences] = useState<PlannerPreferenceId[]>([
    ...initialPlan.preferences,
  ]);
  const [errors, setErrors] = useState<FieldErrors<BudgetPlannerInput>>({});

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const effectiveRegionId = regionId || initialPlan.regionId || regions[0]?.id || "";
  const numericBudget = parseNumericInput(budgetText);

  function togglePreference(prefId: PlannerPreferenceId) {
    setPreferences((prev) =>
      prev.includes(prefId)
        ? prev.filter((item) => item !== prefId)
        : [...prev, prefId],
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const parsed = budgetPlannerSchema.safeParse({
      budget: numericBudget,
      servings,
      regionId: effectiveRegionId,
      preferences,
    });

    if (!parsed.success) {
      setErrors(extractFieldErrors(parsed.error));
      return;
    }

    setErrors({});
    onApply({
      budget: parsed.data.budget,
      servings: parsed.data.servings,
      regionId: parsed.data.regionId,
      preferences: parsed.data.preferences as PlannerPreferenceId[],
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="budget-planner-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
      />

      <div className="relative z-10 flex max-h-[90dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-border-subtle/80 px-6 pb-4 pt-5">
          <div>
            <h2
              id="budget-planner-modal-title"
              className="text-xl font-extrabold tracking-tight text-ink-primary"
            >
              {t("recipes.plannerTitle")}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              {t("recipes.plannerSubtitle")}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t("recipes.plannerCloseAria")}
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border-subtle/70 text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </header>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex-1 space-y-5 overflow-y-auto px-6 py-5"
        >
          {/* Budget per Masak */}
          <div>
            <label
              htmlFor="planner-budget-input"
              className="block text-xs font-bold text-ink-primary"
            >
              {t("recipes.plannerBudgetLabel")}
            </label>

            <div className="relative mt-1.5">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-ink-secondary"
              >
                Rp
              </span>
              <input
                id="planner-budget-input"
                type="text"
                inputMode="numeric"
                value={budgetText}
                onChange={(event) => {
                  const num = parseNumericInput(event.target.value);
                  setBudgetText(num > 0 ? formatNumericInput(num) : "");
                  if (errors.budget) {
                    setErrors((prev) => ({ ...prev, budget: undefined }));
                  }
                }}
                placeholder="50.000"
                className={cn(
                  "h-11 w-full rounded-xl border bg-surface pl-10 pr-4 text-sm font-bold tabular-nums text-ink-primary transition-colors",
                  "focus:outline-none focus:ring-2",
                  errors.budget
                    ? "border-red-500 focus:border-red-500 focus:ring-red-500/15"
                    : "border-border-subtle focus:border-brand-primary focus:ring-brand-primary/15",
                )}
              />
            </div>

            {errors.budget ? (
              <p role="alert" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                {errors.budget}
              </p>
            ) : null}

            <div className="mt-2.5 flex flex-wrap gap-2">
              {BUDGET_PRESETS.map((preset) => {
                const isSelected = numericBudget === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setBudgetText(formatNumericInput(preset));
                      if (errors.budget) {
                        setErrors((prev) => ({ ...prev, budget: undefined }));
                      }
                    }}
                    className={cn(
                      "cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold tabular-nums transition-colors",
                      isSelected
                        ? "border-brand-primary bg-brand-primary text-white shadow-xs"
                        : "border-border-subtle bg-surface text-ink-secondary hover:border-brand-border hover:bg-brand-soft/40 hover:text-ink-primary",
                    )}
                  >
                    {formatRupiah(preset)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Jumlah Porsi */}
          <div>
            <p className="text-xs font-bold text-ink-primary">
              {t("recipes.plannerServingsLabel")}
            </p>
            <div
              role="radiogroup"
              aria-label={t("recipes.plannerServingsAria")}
              className="mt-1.5 grid grid-cols-3 gap-1 rounded-xl bg-surface-muted p-1"
            >
              {SERVINGS_PRESETS.map((preset) => {
                const isSelected = servings === preset.value;
                const labelKey = SERVINGS_LABEL_KEYS[preset.id];
                return (
                  <button
                    key={preset.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setServings(preset.value)}
                    className={cn(
                      "h-9 cursor-pointer rounded-lg text-xs font-semibold transition-colors",
                      isSelected
                        ? "bg-brand-primary text-white shadow-xs"
                        : "text-ink-secondary hover:text-ink-primary",
                    )}
                  >
                    {labelKey ? t(labelKey) : preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Wilayah Belanja */}
          <div>
            <label
              htmlFor="planner-region-select"
              className="block text-xs font-bold text-ink-primary"
            >
              {t("recipes.plannerRegionLabel")}
            </label>
            <div className="relative mt-1.5">
              <MapPinIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <select
                id="planner-region-select"
                value={effectiveRegionId}
                disabled={isLoadingRegions || regions.length === 0}
                onChange={(event) => {
                  setRegionId(event.target.value);
                  if (errors.regionId) {
                    setErrors((prev) => ({ ...prev, regionId: undefined }));
                  }
                }}
                className="h-11 w-full cursor-pointer appearance-none rounded-xl border border-border-subtle bg-surface pl-10 pr-10 text-sm font-medium text-ink-primary transition-colors hover:border-brand-primary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/15 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoadingRegions ? (
                  <option value="">{t("recipes.plannerRegionLoading")}</option>
                ) : regions.length === 0 ? (
                  <option value="">
                    {t("recipes.plannerRegionUnavailable")}
                  </option>
                ) : (
                  regions.map((region) => (
                    <option key={region.id} value={region.id}>
                      {region.region_level === "provinsi"
                        ? `${region.name} (${t("prices.provinceAvgSuffix")})`
                        : region.name}
                    </option>
                  ))
                )}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            </div>

            {regionsError ? (
              <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-red-600 dark:text-red-400">
                <span role="alert">{regionsError}</span>
                <button
                  type="button"
                  onClick={onRetryRegions}
                  className="shrink-0 cursor-pointer font-semibold text-brand-primary hover:underline"
                >
                  {t("common.retry")}
                </button>
              </div>
            ) : errors.regionId ? (
              <p role="alert" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                {errors.regionId}
              </p>
            ) : (
              <p className="mt-1.5 text-[11px] text-ink-muted">
                {t("recipes.plannerRegionHint")}
              </p>
            )}
          </div>

          {/* Preferensi (opsional) */}
          <div>
            <p className="text-xs font-bold text-ink-primary">
              {t("recipes.plannerPrefsLabel")}
            </p>
            <p className="mt-0.5 text-[11px] text-ink-muted">
              {t("recipes.plannerPrefsHint")}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {PLANNER_PREFERENCES.map((pref) => {
                const prefId = pref.id as PlannerPreferenceId;
                const isSelected = preferences.includes(prefId);
                const prefKey = PREF_LABEL_KEYS[pref.id];
                return (
                  <button
                    key={pref.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => togglePreference(prefId)}
                    className={cn(
                      "cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                      isSelected
                        ? "border-brand-primary bg-brand-soft font-semibold text-brand-primary"
                        : "border-border-subtle bg-surface text-ink-secondary hover:border-brand-border hover:text-ink-primary",
                    )}
                  >
                    {prefKey ? t(prefKey) : pref.label}
                  </button>
                );
              })}
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full rounded-xl"
          >
            <span>{t("recipes.plannerSubmit")}</span>
            <ArrowRightIcon />
          </Button>
        </form>
      </div>
    </div>
  );
}
