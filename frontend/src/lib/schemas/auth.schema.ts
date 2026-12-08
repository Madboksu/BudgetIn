import { z } from "zod";
import { REGION_OPTIONS } from "@/data/auth.mock";

const VALID_REGIONS = new Set(REGION_OPTIONS.map((option) => option.value));

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Email atau nomor HP wajib diisi."),
  password: z.string().min(1, "Password wajib diisi."),
  rememberMe: z.boolean(),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Nama lengkap minimal 2 karakter.")
      .max(100, "Nama lengkap maksimal 100 karakter."),
    email: z
      .string()
      .trim()
      .min(1, "Email wajib diisi.")
      .pipe(z.email("Masukkan alamat email yang valid.")),
    password: z
      .string()
      .min(8, "Password minimal 8 karakter."),
    confirmPassword: z
      .string()
      .min(1, "Konfirmasi password wajib diisi."),
    region: z
      .string()
      .refine(
        (value) => VALID_REGIONS.has(value),
        "Silakan pilih wilayah terlebih dahulu.",
      ),
    acceptTerms: z
      .boolean()
      .refine(
        (accepted) => accepted,
        "Kamu harus menyetujui Syarat & Ketentuan.",
      ),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi password tidak cocok.",
    path: ["confirmPassword"],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;
