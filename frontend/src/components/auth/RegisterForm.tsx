"use client";

import { useState, type FormEvent } from "react";
import { TermsModal } from "@/components/legal";
import {
  ArrowRightIcon,
  Button,
  FormField,
  MapPinIcon,
  PasswordInput,
  SelectInput,
  TextInput,
} from "@/components/ui";
import { REGION_OPTIONS, REGISTER_COPY } from "@/data/auth.mock";
import { ROUTES } from "@/lib/routes";
import {
  extractFieldErrors,
  registerSchema,
  type FieldErrors,
  type RegisterFormValues,
} from "@/lib/schemas";
import { AuthCard } from "./AuthCard";
import { AuthFooter } from "./AuthFooter";

export function RegisterForm() {
  const [values, setValues] = useState<RegisterFormValues>({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    region: "",
    acceptTerms: false,
  });
  const [errors, setErrors] = useState<FieldErrors<RegisterFormValues>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isTermsOpen, setIsTermsOpen] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = registerSchema.safeParse(values);

    if (!parsed.success) {
      setErrors(extractFieldErrors(parsed.error));
      setStatusMessage(null);
      return;
    }

    setErrors({});
    const regionLabel =
      REGION_OPTIONS.find((option) => option.value === parsed.data.region)
        ?.label ?? parsed.data.region;

    setStatusMessage(
      `Mode dummy: akun "${parsed.data.fullName}" (${regionLabel}) valid (Zod) dan siap dikirim ke API /api/v1/auth/register.`,
    );
  }

  return (
    <AuthCard
      title={REGISTER_COPY.title}
      subtitle={REGISTER_COPY.subtitle}
      size="md"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FormField
            id="register-full-name"
            label={REGISTER_COPY.fullNameLabel}
            required
            error={errors.fullName}
          >
            <TextInput
              id="register-full-name"
              name="fullName"
              type="text"
              autoComplete="name"
              placeholder={REGISTER_COPY.fullNamePlaceholder}
              value={values.fullName}
              hasError={Boolean(errors.fullName)}
              onChange={(event) => {
                setValues((prev) => ({ ...prev, fullName: event.target.value }));
                if (errors.fullName) {
                  setErrors((prev) => ({ ...prev, fullName: undefined }));
                }
              }}
            />
          </FormField>

          <FormField
            id="register-email"
            label={REGISTER_COPY.emailLabel}
            required
            error={errors.email}
          >
            <TextInput
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder={REGISTER_COPY.emailPlaceholder}
              value={values.email}
              hasError={Boolean(errors.email)}
              onChange={(event) => {
                setValues((prev) => ({ ...prev, email: event.target.value }));
                if (errors.email) {
                  setErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
            />
          </FormField>

          <FormField
            id="register-password"
            label={REGISTER_COPY.passwordLabel}
            required
            error={errors.password}
          >
            <PasswordInput
              id="register-password"
              name="password"
              autoComplete="new-password"
              placeholder={REGISTER_COPY.passwordPlaceholder}
              value={values.password}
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
            label={REGISTER_COPY.confirmPasswordLabel}
            required
            error={errors.confirmPassword}
          >
            <PasswordInput
              id="register-confirm-password"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder={REGISTER_COPY.confirmPasswordPlaceholder}
              value={values.confirmPassword}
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
          label={REGISTER_COPY.regionLabel}
          required
          error={errors.region}
        >
          <SelectInput
            id="register-region"
            name="region"
            placeholder={REGISTER_COPY.regionPlaceholder}
            leadingIcon={<MapPinIcon />}
            options={REGION_OPTIONS}
            value={values.region}
            hasError={Boolean(errors.region)}
            onChange={(event) => {
              setValues((prev) => ({ ...prev, region: event.target.value }));
              if (errors.region) {
                setErrors((prev) => ({ ...prev, region: undefined }));
              }
            }}
          />
          <p className="text-[11px] leading-relaxed text-ink-muted">
            {REGISTER_COPY.regionHint}
          </p>
        </FormField>

        <div>
          <div className="flex items-start gap-2 text-xs leading-relaxed text-ink-secondary">
            <input
              id="register-accept-terms"
              type="checkbox"
              checked={values.acceptTerms}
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
                Saya menyetujui{" "}
              </label>
              <button
                type="button"
                onClick={() => setIsTermsOpen(true)}
                className="cursor-pointer font-semibold text-brand-primary underline decoration-brand-primary/50 underline-offset-2 transition-colors hover:text-brand-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
              >
                Syarat &amp; Ketentuan BudgetIN
              </button>
              .
            </span>
          </div>

          {errors.acceptTerms ? (
            <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
              {errors.acceptTerms}
            </p>
          ) : null}
        </div>

        {statusMessage ? (
          <p
            role="status"
            className="rounded-xl border border-brand-border bg-brand-soft px-3.5 py-2.5 text-xs font-medium text-brand-primary"
          >
            {statusMessage}
          </p>
        ) : null}

        <Button type="submit" variant="primary" size="lg" className="w-full">
          <span>{REGISTER_COPY.submitLabel}</span>
          <ArrowRightIcon />
        </Button>
      </form>

      <AuthFooter
        promptText={REGISTER_COPY.hasAccountText}
        actionLabel={REGISTER_COPY.loginLinkLabel}
        actionHref={ROUTES.login}
        backHomeLabel={REGISTER_COPY.backHomeLabel}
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
