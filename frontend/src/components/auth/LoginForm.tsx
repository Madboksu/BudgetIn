"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLocale } from "@/components/preferences";
import {
  ArrowRightIcon,
  Button,
  FormField,
  PasswordInput,
  TextInput,
} from "@/components/ui";
import { ApiError, loginUser } from "@/lib/api/auth";
import { ROUTES } from "@/lib/routes";
import {
  extractFieldErrors,
  loginSchema,
  type FieldErrors,
  type LoginFormValues,
} from "@/lib/schemas";
import { AuthCard } from "./AuthCard";
import { AuthFooter } from "./AuthFooter";
import { useAuth } from "./AuthProvider";

export function LoginForm() {
  const router = useRouter();
  const { user, setUser, logout } = useAuth();
  const { t } = useLocale();

  const [values, setValues] = useState<LoginFormValues>({
    email: "",
    password: "",
    rememberMe: true,
  });
  const [errors, setErrors] = useState<FieldErrors<LoginFormValues>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = loginSchema.safeParse(values);

    if (!parsed.success) {
      setErrors(extractFieldErrors(parsed.error));
      setApiError(null);
      setInfoMessage(null);
      return;
    }

    setErrors({});
    setApiError(null);
    setInfoMessage(null);
    setIsSubmitting(true);

    try {
      const authenticatedUser = await loginUser({
        email: parsed.data.email,
        password: parsed.data.password,
        remember_me: parsed.data.rememberMe,
      });

      setUser(authenticatedUser);
      router.push(ROUTES.home);
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError) {
        setApiError(error.message);
      } else {
        setApiError("Terjadi kesalahan saat masuk. Silakan coba lagi.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthCard title={t("auth.loginTitle")} subtitle={t("auth.loginSubtitle")} size="sm">
      {user ? (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-3 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <p className="font-semibold">
            Kamu sudah masuk sebagai {user.name} ({user.email}).
          </p>
          <div className="mt-2 flex items-center gap-3">
            <Link
              href={ROUTES.home}
              className="font-semibold text-brand-primary underline underline-offset-2"
            >
              Ke Beranda
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="cursor-pointer font-medium text-ink-secondary hover:text-ink-primary"
            >
              Keluar akun
            </button>
          </div>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField
          id="login-email"
          label={t("auth.emailLabel")}
          required
          error={errors.email}
        >
          <TextInput
            id="login-email"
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
          id="login-password"
          label={t("auth.passwordLabel")}
          required
          error={errors.password}
        >
          <PasswordInput
            id="login-password"
            name="password"
            autoComplete="current-password"
            placeholder={t("auth.passwordPlaceholder")}
            value={values.password}
            disabled={isSubmitting}
            hasError={Boolean(errors.password)}
            showTextLabel
            onChange={(event) => {
              setValues((prev) => ({ ...prev, password: event.target.value }));
              if (errors.password) {
                setErrors((prev) => ({ ...prev, password: undefined }));
              }
              if (apiError) setApiError(null);
            }}
          />
        </FormField>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <label
            htmlFor="login-remember"
            className="inline-flex cursor-pointer items-center gap-2 text-xs text-ink-secondary"
          >
            <input
              id="login-remember"
              type="checkbox"
              checked={values.rememberMe}
              disabled={isSubmitting}
              onChange={(event) =>
                setValues((prev) => ({
                  ...prev,
                  rememberMe: event.target.checked,
                }))
              }
              className="h-4 w-4 rounded border-border-subtle accent-brand-primary"
            />
            <span>{t("auth.rememberLabel")}</span>
          </label>

          <button
            type="button"
            onClick={() =>
              setInfoMessage(
                "Fitur reset password belum tersedia di backend saat ini.",
              )
            }
            className="cursor-pointer text-xs font-semibold text-brand-primary underline-offset-4 transition-colors hover:text-brand-primary-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            {t("auth.forgotPasswordLabel")}
          </button>
        </div>

        {apiError ? (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {apiError}
          </p>
        ) : null}

        {infoMessage ? (
          <p
            role="status"
            className="rounded-xl border border-brand-border bg-brand-soft px-3.5 py-2.5 text-xs font-medium text-brand-primary"
          >
            {infoMessage}
          </p>
        ) : null}

        <div className="pt-1">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={isSubmitting}
            className="w-full"
          >
            <span>
              {isSubmitting ? t("auth.loginSubmitting") : t("auth.loginSubmit")}
            </span>
            {!isSubmitting ? <ArrowRightIcon /> : null}
          </Button>
        </div>
      </form>

      <AuthFooter
        promptText={t("auth.noAccountText")}
        actionLabel={t("auth.registerLink")}
        actionHref={ROUTES.register}
        backHomeLabel={t("auth.backHome")}
      />
    </AuthCard>
  );
}
