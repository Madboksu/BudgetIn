"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowRightIcon,
  Button,
  FormField,
  PasswordInput,
  TextInput,
} from "@/components/ui";
import { LOGIN_COPY } from "@/data/auth.mock";
import { ROUTES } from "@/lib/routes";
import type { LoginFormValues } from "@/types/auth";
import { AuthCard } from "./AuthCard";
import { AuthFooter } from "./AuthFooter";

interface LoginErrors {
  identifier?: string;
  password?: string;
}

export function LoginForm() {
  const [values, setValues] = useState<LoginFormValues>({
    identifier: "",
    password: "",
    rememberMe: true,
  });
  const [errors, setErrors] = useState<LoginErrors>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  function validate(): LoginErrors {
    const nextErrors: LoginErrors = {};
    if (!values.identifier.trim()) {
      nextErrors.identifier = "Email atau nomor HP wajib diisi.";
    }
    if (!values.password) {
      nextErrors.password = "Password wajib diisi.";
    }
    return nextErrors;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      setStatusMessage(null);
      return;
    }

    setStatusMessage(
      `Mode dummy: data login untuk "${values.identifier.trim()}" valid dan siap dihubungkan ke API /api/v1/auth/login.`,
    );
  }

  return (
    <AuthCard title={LOGIN_COPY.title} subtitle={LOGIN_COPY.subtitle} size="sm">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField
          id="login-identifier"
          label={LOGIN_COPY.identifierLabel}
          required
          error={errors.identifier}
        >
          <TextInput
            id="login-identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            placeholder={LOGIN_COPY.identifierPlaceholder}
            value={values.identifier}
            hasError={Boolean(errors.identifier)}
            onChange={(event) => {
              setValues((prev) => ({ ...prev, identifier: event.target.value }));
              if (errors.identifier) {
                setErrors((prev) => ({ ...prev, identifier: undefined }));
              }
            }}
          />
        </FormField>

        <FormField
          id="login-password"
          label={LOGIN_COPY.passwordLabel}
          required
          error={errors.password}
        >
          <PasswordInput
            id="login-password"
            name="password"
            autoComplete="current-password"
            placeholder={LOGIN_COPY.passwordPlaceholder}
            value={values.password}
            hasError={Boolean(errors.password)}
            showTextLabel
            onChange={(event) => {
              setValues((prev) => ({ ...prev, password: event.target.value }));
              if (errors.password) {
                setErrors((prev) => ({ ...prev, password: undefined }));
              }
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
              onChange={(event) =>
                setValues((prev) => ({
                  ...prev,
                  rememberMe: event.target.checked,
                }))
              }
              className="h-4 w-4 rounded border-border-subtle accent-brand-primary"
            />
            <span>{LOGIN_COPY.rememberLabel}</span>
          </label>

          <button
            type="button"
            onClick={() =>
              setStatusMessage(
                "Mode dummy: fitur reset password akan tersedia setelah integrasi backend.",
              )
            }
            className="cursor-pointer text-xs font-semibold text-brand-primary transition-colors hover:text-brand-primary-hover hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            {LOGIN_COPY.forgotPasswordLabel}
          </button>
        </div>

        {statusMessage ? (
          <p
            role="status"
            className="rounded-xl border border-brand-border bg-brand-soft px-3.5 py-2.5 text-xs font-medium text-brand-primary"
          >
            {statusMessage}
          </p>
        ) : null}

        <div className="pt-1">
          <Button type="submit" variant="primary" size="lg" className="w-full">
            <span>{LOGIN_COPY.submitLabel}</span>
            <ArrowRightIcon />
          </Button>
        </div>
      </form>

      <AuthFooter
        promptText={LOGIN_COPY.noAccountText}
        actionLabel={LOGIN_COPY.registerLinkLabel}
        actionHref={ROUTES.register}
        backHomeLabel={LOGIN_COPY.backHomeLabel}
      />
    </AuthCard>
  );
}
