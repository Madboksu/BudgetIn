import { expect, test } from "@playwright/test";
import { installMockApi } from "./helpers/mock-api";

test("wajib isi popup budget saat belum ada session cookie, lalu navigasi ke /recipes/[id]", async ({
  page,
}) => {
  await installMockApi(page);

  await page.goto("/recipes");

  // 1. Akses pertama tanpa cookie -> popup Atur Budget Masakmu otomatis terbuka
  const dialog = page.getByRole("dialog", { name: "Atur Budget Masakmu" });
  await expect(dialog).toBeVisible();

  // Submit dengan preset default Rp 50.000, 1–2 Porsi, Kota Surabaya
  await dialog.getByRole("button", { name: /Buat Rencana Menu/i }).click();
  await expect(dialog).toBeHidden();

  // 2. Kartu resep muncul dengan estimasi & hemat asli
  await expect(page.getByText("Soto Ayam Lamongan")).toBeVisible();
  await expect(page.getByText(/Hemat Rp\s?22\.000/)).toBeVisible();

  // 3. Reload halaman -> cookie bertahan, popup tidak muncul lagi
  await page.reload();
  await expect(
    page.getByRole("dialog", { name: "Atur Budget Masakmu" }),
  ).toBeHidden();
  await expect(page.getByText("Soto Ayam Lamongan")).toBeVisible();

  // 4. Klik Details -> berpindah ke route /recipes/rec-soto (bukan popup)
  await page.getByRole("link", { name: "Details" }).first().click();
  await expect(page).toHaveURL(/\/recipes\/rec-soto/);
  await expect(
    page.getByRole("heading", { name: "Soto Ayam Lamongan" }),
  ).toBeVisible();
  await expect(page.getByText("Rincian Bahan")).toBeVisible();
});
