import type { Metadata } from "next";
import { Suspense } from "react";
import { RecipeDetailView } from "@/components/recipes";
import { Container } from "@/components/ui";

export const metadata: Metadata = {
  title: "Detail Resep & Rincian Biaya",
  description:
    "Lihat rincian bahan, estimasi biaya masak berdasarkan harga PIHPS Jawa Timur, dan langkah memasak lengkap di BudgetIN.",
};

function RecipeDetailFallback() {
  return (
    <main className="flex-1 py-8 sm:py-10">
      <Container className="space-y-6">
        <div className="h-5 w-40 animate-pulse rounded-lg bg-surface-muted" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="h-36 animate-pulse rounded-2xl bg-surface-muted lg:col-span-8" />
          <div className="h-36 animate-pulse rounded-2xl bg-surface-muted lg:col-span-4" />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-80 animate-pulse rounded-2xl bg-surface-muted lg:col-span-7" />
          <div className="h-80 animate-pulse rounded-2xl bg-surface-muted lg:col-span-5" />
        </div>
      </Container>
    </main>
  );
}

export default function RecipeDetailPage() {
  return (
    <Suspense fallback={<RecipeDetailFallback />}>
      <RecipeDetailView />
    </Suspense>
  );
}
