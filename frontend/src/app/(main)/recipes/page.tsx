import type { Metadata } from "next";
import { Suspense } from "react";
import { RecipesCatalog } from "@/components/recipes";
import { Container } from "@/components/ui";

export const metadata: Metadata = {
  title: "Rekomendasi & Jelajah Resep",
  description:
    "Atur budget masak harianmu dan temukan rekomendasi resep hemat berdasarkan harga bahan pangan PIHPS Bank Indonesia di wilayahmu.",
};

function RecipesFallback() {
  return (
    <main className="flex-1 py-8 sm:py-10">
      <Container className="space-y-6">
        <div className="h-16 animate-pulse rounded-2xl bg-surface-muted" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-96 animate-pulse rounded-2xl bg-surface-muted lg:col-span-3" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 lg:col-span-9">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="h-44 animate-pulse rounded-2xl bg-surface-muted"
              />
            ))}
          </div>
        </div>
      </Container>
    </main>
  );
}

export default function RecipesPage() {
  return (
    <Suspense fallback={<RecipesFallback />}>
      <RecipesCatalog />
    </Suspense>
  );
}
