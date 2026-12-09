import { expect, test } from "@playwright/test";
import { installMockApi } from "./helpers/mock-api";

test("validasi login, simpan resep, dan ubah porsi campur per kartu di /saved-recipes", async ({
  page,
}) => {
  await installMockApi(page);

  // 1. Validasi Zod pada form login
  await page.goto("/login");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page.getByText("Email wajib diisi.")).toBeVisible();

  // 2. Login dengan akun valid
  await page.getByLabel(/Email/i).fill("siti@example.com");
  await page.getByLabel(/^Password/i).fill("password123");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/$/);

  // 3. Buka /recipes, isi budget, lalu simpan 2 resep
  await page.goto("/recipes");
  await page
    .getByRole("dialog", { name: "Atur Budget Masakmu" })
    .getByRole("button", { name: /Buat Rencana Menu/i })
    .click();

  await page
    .getByRole("button", { name: "Simpan Soto Ayam Lamongan" })
    .click();
  await page
    .getByRole("button", { name: "Simpan Tumis Tahu Kecap Gurih" })
    .click();

  // 4. Buka /saved-recipes lewat dropdown profil AccountMenu (bukan di navbar)
  await page.getByRole("button", { name: /Menu akun Siti Tester/i }).click();
  await page.getByRole("menuitem", { name: "Resep Tersimpan" }).click();
  await expect(page).toHaveURL(/\/saved-recipes$/);
  await expect(
    page.getByRole("heading", { name: "Resep Tersimpan" }),
  ).toBeVisible();

  await expect(
    page.getByRole("link", { name: "Soto Ayam Lamongan" }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Tumis Tahu Kecap Gurih" }).first(),
  ).toBeVisible();

  // 5. Ubah porsi HANYA untuk Soto Ayam Lamongan (1-2 -> 3-4)
  const sotoGroup = page.getByRole("radiogroup", {
    name: "Pilih porsi untuk Soto Ayam Lamongan",
  });
  await sotoGroup.getByRole("radio", { name: "3-4" }).click();

  // Estimasi Soto naik jadi 2x (Rp 56.000), sementara Tumis Tahu tetap Rp 15.000
  await expect(page.getByText(/Rp\s?56\.000/).first()).toBeVisible();
  await expect(page.getByText(/Rp\s?15\.000/).first()).toBeVisible();

  // 6. Hapus Tumis Tahu dari resep tersimpan
  await page
    .getByRole("button", {
      name: "Hapus Tumis Tahu Kecap Gurih dari resep tersimpan",
    })
    .click();
  await expect(
    page.getByRole("radiogroup", {
      name: "Pilih porsi untuk Tumis Tahu Kecap Gurih",
    }),
  ).toBeHidden();
});
