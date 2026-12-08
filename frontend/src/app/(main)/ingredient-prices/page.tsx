import type { Metadata } from "next";
import { IngredientPricesCatalog } from "@/components/prices";

export const metadata: Metadata = {
  title: "Daftar Harga Bahan Pangan",
  description:
    "Pantau daftar harga bahan pangan terkini per wilayah, filter kategori, urutkan harga, dan lihat tren riwayat harga harian di BudgetIN.",
};

export default function IngredientPricesPage() {
  return <IngredientPricesCatalog />;
}
