import { describe, expect, it } from "vitest";
import {
  budgetPlannerSchema,
  extractFieldErrors,
  loginSchema,
  registerSchema,
} from "@/lib/schemas";

describe("auth & planner Zod schemas", () => {
  it("validates loginSchema for valid and invalid inputs", () => {
    const valid = loginSchema.safeParse({
      email: "user@example.com",
      password: "secret",
      rememberMe: true,
    });
    expect(valid.success).toBe(true);

    const invalid = loginSchema.safeParse({
      email: "bukan-email",
      password: "",
      rememberMe: false,
    });
    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      const errs = extractFieldErrors(invalid.error);
      expect(errs.email).toBeTruthy();
      expect(errs.password).toBeTruthy();
    }
  });

  it("rejects registerSchema when confirmPassword does not match or terms unchecked", () => {
    const res = registerSchema.safeParse({
      fullName: "Siti Rahmawati",
      email: "siti@example.com",
      password: "password123",
      confirmPassword: "password456",
      region: "Kota Surabaya",
      acceptTerms: false,
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      const errs = extractFieldErrors(res.error);
      expect(errs.confirmPassword).toBe("Konfirmasi password tidak cocok.");
      expect(errs.acceptTerms).toBeTruthy();
    }
  });

  it("validates budgetPlannerSchema minimum budget and required regionId", () => {
    const tooLow = budgetPlannerSchema.safeParse({
      budget: 2000,
      servings: 2,
      regionId: "",
      preferences: [],
    });
    expect(tooLow.success).toBe(false);
    if (!tooLow.success) {
      const errs = extractFieldErrors(tooLow.error);
      expect(errs.budget).toBe("Budget minimal Rp 5.000.");
      expect(errs.regionId).toBe("Silakan pilih wilayah belanja.");
    }

    const ok = budgetPlannerSchema.safeParse({
      budget: 50000,
      servings: 4,
      regionId: "reg-sby",
      preferences: ["tanpa-pedas", "cepat-dimasak"],
    });
    expect(ok.success).toBe(true);
  });
});
