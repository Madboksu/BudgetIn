import type { Metadata } from "next";
import { Suspense } from "react";
import { IngredientPriceDetailView } from "@/components/prices";
import { Container } from "@/components/ui";

export const metadata: Metadata = {
  title: "Riwayat Harga Bahan Pangan",
  description:
    "Lihat tren perubahan harga harian, statistik tertinggi/terendah, rata-rata periode, dan rekomendasi menu hemat berdasarkan bahan pangan di BudgetIN.",
};

function DetailFallback() {
  return (
    <main className="flex-1 py-8 sm:py-10">
      <Container className="space-y-6">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="h-24 animate-pulse rounded-2xl bg-surface-muted lg:col-span-8" />
          <div className="h-24 animate-pulse rounded-2xl bg-surface-muted lg:col-span-4" />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-[420px] animate-pulse rounded-2xl bg-surface-muted lg:col-span-8" />
          <div className="h-[320px] animate-pulse rounded-2xl bg-surface-muted lg:col-span-4" />
        </div>
      </Container>
    </main>
  );
}

export default function IngredientPriceDetailPage() {
  return (
    <Suspense fallback={<DetailFallback />}>
      <IngredientPriceDetailView />
    </Suspense>
  );
}
