import { expect, test } from "@playwright/test";
import { installMockApi } from "./helpers/mock-api";

test("menampilkan daftar harga PIHPS Jawa Timur dan halaman detail riwayat harga", async ({
  page,
}) => {
  await installMockApi(page);

  await page.goto("/ingredient-prices");

  await expect(
    page.getByRole("heading", { name: "Daftar Harga Bahan Pangan" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Beras Kualitas Medium I" }).first(),
  ).toBeVisible();

  // Ganti wilayah ke Kota Malang
  await page.getByLabel("Pilih wilayah harga bahan pangan").selectOption("reg-mlg");
  await expect(page.getByText(/Rp\s?14\.000/).first()).toBeVisible();

  // Buka detail bahan -> pindah ke halaman /ingredient-prices/[id]
  await page.getByRole("link", { name: "Beras Kualitas Medium I" }).first().click();
  await expect(page).toHaveURL(/\/ingredient-prices\/ing-beras/);
  await expect(
    page.getByRole("heading", { name: /Riwayat Harga: Beras Kualitas Medium I/i }),
  ).toBeVisible();

  // Uji perpindahan periode 7 Hari / 1 Bulan / 3 Bulan
  await page.getByRole("tab", { name: "7 Hari" }).click();
  await page.getByRole("tab", { name: "3 Bulan" }).click();
  await expect(page.getByText(/Tren Perubahan Harga/i)).toBeVisible();
});
