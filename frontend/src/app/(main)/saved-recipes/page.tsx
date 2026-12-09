import type { Metadata } from "next";
import { Suspense } from "react";
import { SavedRecipesCatalog } from "@/components/recipes";
import { Container } from "@/components/ui";

export const metadata: Metadata = {
  title: "Resep Tersimpan",
  description:
    "Lihat dan kelola daftar resep masakan hemat yang sudah kamu simpan di akun BudgetIN.",
};

function SavedRecipesFallback() {
  return (
    <main className="flex-1 py-8 sm:py-10">
      <Container className="space-y-6">
        <div className="h-14 animate-pulse rounded-2xl bg-surface-muted" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-2xl bg-surface-muted"
            />
          ))}
        </div>
      </Container>
    </main>
  );
}

export default function SavedRecipesPage() {
  return (
    <Suspense fallback={<SavedRecipesFallback />}>
      <SavedRecipesCatalog />
    </Suspense>
  );
}
