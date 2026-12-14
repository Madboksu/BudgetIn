import { expect, test } from "@playwright/test";
import { installMockApi } from "./helpers/mock-api";

test.describe("Multi-screen Duplicate & Extended display", () => {
  test("membuka layar Duplicate dan menyinkronkan navigasi secara real-time", async ({
    page,
  }) => {
    await installMockApi(page);
    await page.goto("/");

    // Buka menu pengaturan multi-layar
    await page.getByTestId("display-mode-trigger").click();
    await expect(page.getByTestId("display-mode-menu")).toBeVisible();

    // Klik Duplicate Layar dan tangkap jendela popup kedua
    const popupPromise = page.waitForEvent("popup");
    await page.getByTestId("display-mode-duplicate-btn").click();
    const secondaryPage = await popupPromise;
    await installMockApi(secondaryPage);
    await secondaryPage.waitForLoadState("domcontentloaded");

    // Verifikasi jendela kedua terbuka dalam mode duplicate dengan banner status
    await expect(secondaryPage).toHaveURL(/screenMode=duplicate/);
    await expect(
      secondaryPage.getByTestId("secondary-screen-banner"),
    ).toBeVisible();

    // Navigasi di layar utama ke /recipes -> layar kedua harus ikut berpindah otomatis
    await page.getByRole("link", { name: "Resep" }).first().click();
    await expect(page).toHaveURL(/\/recipes/);
    await expect(secondaryPage).toHaveURL(/\/recipes.*screenMode=duplicate/);

    // Putuskan koneksi dari layar utama
    await page.getByTestId("display-mode-trigger").click();
    await page.getByTestId("display-mode-disconnect-btn").click();
    await expect(secondaryPage.isClosed()).toBe(true);
  });

  test("membuka layar Extended dan mengirim halaman berbeda ke layar kedua", async ({
    page,
  }) => {
    await installMockApi(page);
    await page.goto("/recipes");

    // Buka menu multi-layar dan pilih Extended Layar
    await page.getByTestId("display-mode-trigger").click();
    const popupPromise = page.waitForEvent("popup");
    await page.getByTestId("display-mode-extended-btn").click();
    const secondaryPage = await popupPromise;
    await installMockApi(secondaryPage);
    await secondaryPage.waitForLoadState("domcontentloaded");

    // Dari /recipes, layar extended otomatis membuka /ingredient-prices
    await expect(secondaryPage).toHaveURL(
      /\/ingredient-prices.*screenMode=extended/,
    );
    await expect(
      secondaryPage.getByTestId("secondary-screen-banner"),
    ).toBeVisible();

    // Kirim halaman Beranda ke layar kedua dari menu layar utama
    await page.getByTestId("display-mode-trigger").click();
    await page.getByTestId("send-route-home").click();
    await expect(secondaryPage).toHaveURL(/\/\?screenMode=extended/);

    // Layar utama tetap berada di /recipes (tidak ikut berubah)
    await expect(page).toHaveURL(/\/recipes/);

    await secondaryPage.close();
  });
});
