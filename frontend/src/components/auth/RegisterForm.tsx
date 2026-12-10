"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { TermsModal } from "@/components/legal";
import { useLocale } from "@/components/preferences";
import {
  ArrowRightIcon,
  Button,
  FormField,
  MapPinIcon,
  PasswordInput,
  SelectInput,
  TextInput,
} from "@/components/ui";
import { REGION_OPTIONS } from "@/data/auth.mock";
import { ApiError, registerUser } from "@/lib/api/auth";
import { DEFAULT_PIHPS_PROVINCE, fetchRegions } from "@/lib/api/prices";
import type { RegionOption } from "@/types/auth";
import { ROUTES } from "@/lib/routes";
import {
  extractFieldErrors,
  registerSchema,
  type FieldErrors,
  type RegisterFormValues,
} from "@/lib/schemas";
import { savePreferredRegion } from "@/lib/storage";
import { AuthCard } from "./AuthCard";
import { AuthFooter } from "./AuthFooter";
import { useAuth } from "./AuthProvider";

export function RegisterForm() {
  const router = useRouter();
  const { setUser } = useAuth();
  const { t } = useLocale();

  const [values, setValues] = useState<RegisterFormValues>({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    region: "",
    acceptTerms: false,
  });
  const [errors, setErrors] = useState<FieldErrors<RegisterFormValues>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [regionOptions, setRegionOptions] =
    useState<readonly RegionOption[]>(REGION_OPTIONS);

  useEffect(() => {
    let isCancelled = false;

    fetchRegions({ province: DEFAULT_PIHPS_PROVINCE })
      .then((list) => {
        if (isCancelled || list.length === 0) return;
        setRegionOptions(
          list.map((region) => ({
            value: region.name,
            label:
              region.region_level === "provinsi"
                ? `${region.name} (Rata-rata Provinsi)`
                : region.name,
          })),
        );
      })
      .catch(() => {
        // Fallback ke daftar wilayah PIHPS Jawa Timur bawaan jika backend belum aktif
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = registerSchema.safeParse(values);

    if (!parsed.success) {
      setErrors(extractFieldErrors(parsed.error));
      setApiError(null);
      return;
    }

    setErrors({});
    setApiError(null);
    setIsSubmitting(true);

    try {
      const createdUser = await registerUser({
        name: parsed.data.fullName,
        email: parsed.data.email,
        password: parsed.data.password,
      });

      savePreferredRegion(parsed.data.region);
      setUser(createdUser);
      router.push(ROUTES.home);
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError) {
        setApiError(error.message);
      } else {
        setApiError("Terjadi kesalahan saat mendaftar. Silakan coba lagi.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthCard
      title={t("auth.registerTitle")}
      subtitle={t("auth.registerSubtitle")}
      size="md"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FormField
            id="register-full-name"
            label={t("auth.fullNameLabel")}
            required
            error={errors.fullName}
          >
            <TextInput
              id="register-full-name"
              name="fullName"
              type="text"
              autoComplete="name"
              placeholder={t("auth.fullNamePlaceholder")}
              value={values.fullName}
              disabled={isSubmitting}
              hasError={Boolean(errors.fullName)}
              onChange={(event) => {
                setValues((prev) => ({ ...prev, fullName: event.target.value }));
                if (errors.fullName) {
                  setErrors((prev) => ({ ...prev, fullName: undefined }));
                }
                if (apiError) setApiError(null);
              }}
            />
          </FormField>

          <FormField
            id="register-email"
            label={t("auth.emailLabel")}
            required
            error={errors.email}
          >
            <TextInput
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder={t("auth.emailPlaceholder")}
              value={values.email}
              disabled={isSubmitting}
              hasError={Boolean(errors.email)}
              onChange={(event) => {
                setValues((prev) => ({ ...prev, email: event.target.value }));
                if (errors.email) {
                  setErrors((prev) => ({ ...prev, email: undefined }));
                }
                if (apiError) setApiError(null);
              }}
            />
          </FormField>

          <FormField
            id="register-password"
            label={t("auth.passwordLabel")}
            required
            error={errors.password}
          >
            <PasswordInput
              id="register-password"
              name="password"
              autoComplete="new-password"
              placeholder={t("auth.registerPasswordPlaceholder")}
              value={values.password}
              disabled={isSubmitting}
              hasError={Boolean(errors.password)}
              onChange={(event) => {
                setValues((prev) => ({ ...prev, password: event.target.value }));
                if (errors.password) {
                  setErrors((prev) => ({ ...prev, password: undefined }));
                }
              }}
            />
          </FormField>

          <FormField
            id="register-confirm-password"
            label={t("auth.confirmPasswordLabel")}
            required
            error={errors.confirmPassword}
          >
            <PasswordInput
              id="register-confirm-password"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder={t("auth.confirmPasswordPlaceholder")}
              value={values.confirmPassword}
              disabled={isSubmitting}
              hasError={Boolean(errors.confirmPassword)}
              onChange={(event) => {
                setValues((prev) => ({
                  ...prev,
                  confirmPassword: event.target.value,
                }));
                if (errors.confirmPassword) {
                  setErrors((prev) => ({
                    ...prev,
                    confirmPassword: undefined,
                  }));
                }
              }}
            />
          </FormField>
        </div>

        <FormField
          id="register-region"
          label={t("auth.regionLabel")}
          required
          error={errors.region}
        >
          <SelectInput
            id="register-region"
            name="region"
            placeholder={t("auth.regionPlaceholder")}
            leadingIcon={<MapPinIcon />}
            options={regionOptions}
            value={values.region}
            disabled={isSubmitting}
            hasError={Boolean(errors.region)}
            onChange={(event) => {
              setValues((prev) => ({ ...prev, region: event.target.value }));
              if (errors.region) {
                setErrors((prev) => ({ ...prev, region: undefined }));
              }
            }}
          />
          <p className="text-[11px] leading-relaxed text-ink-muted">
            {t("auth.regionHint")}
          </p>
        </FormField>

        <div>
          <div className="flex items-start gap-2 text-xs leading-relaxed text-ink-secondary">
            <input
              id="register-accept-terms"
              type="checkbox"
              checked={values.acceptTerms}
              disabled={isSubmitting}
              onChange={(event) => {
                setValues((prev) => ({
                  ...prev,
                  acceptTerms: event.target.checked,
                }));
                if (errors.acceptTerms) {
                  setErrors((prev) => ({ ...prev, acceptTerms: undefined }));
                }
              }}
              className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-border-subtle accent-brand-primary"
            />
            <span>
              <label
                htmlFor="register-accept-terms"
                className="cursor-pointer"
              >
                {t("auth.agreePrefix")}{" "}
              </label>
              <button
                type="button"
                onClick={() => setIsTermsOpen(true)}
                className="cursor-pointer font-semibold text-brand-primary underline decoration-brand-primary/50 underline-offset-2 transition-colors hover:text-brand-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
              >
                {t("auth.termsLink")}
              </button>{" "}
              {t("auth.agreeSuffix")}
            </span>
          </div>

          {errors.acceptTerms ? (
            <p role="alert" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
              {errors.acceptTerms}
            </p>
          ) : null}
        </div>

        {apiError ? (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {apiError}
          </p>
        ) : null}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={isSubmitting}
          className="w-full"
        >
          <span>
            {isSubmitting
              ? t("auth.registerSubmitting")
              : t("auth.registerSubmit")}
          </span>
          {!isSubmitting ? <ArrowRightIcon /> : null}
        </Button>
      </form>

      <AuthFooter
        promptText={t("auth.hasAccountText")}
        actionLabel={t("auth.loginLink")}
        actionHref={ROUTES.login}
        backHomeLabel={t("auth.backHome")}
      />

      <TermsModal
        isOpen={isTermsOpen}
        onClose={() => setIsTermsOpen(false)}
        onAccept={() => {
          setValues((prev) => ({ ...prev, acceptTerms: true }));
          if (errors.acceptTerms) {
            setErrors((prev) => ({ ...prev, acceptTerms: undefined }));
          }
        }}
      />
    </AuthCard>
  );
}
