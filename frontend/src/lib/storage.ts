import { budgetPlannerSchema } from "@/lib/schemas";
import {
  PLANNER_PREFERENCES,
  type BudgetPlanState,
  type PlannerPreferenceId,
} from "@/types/recipes";

const PREFERRED_REGION_KEY = "budgetin:preferred_region";
const BUDGET_PLAN_COOKIE_KEY = "budgetin_budget_plan";

const VALID_PREFERENCE_IDS = new Set<string>(
  PLANNER_PREFERENCES.map((item) => item.id),
);

const budgetPlanListeners = new Set<() => void>();

function notifyBudgetPlanListeners(): void {
  for (const listener of budgetPlanListeners) {
    listener();
  }
}

export function savePreferredRegion(region: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFERRED_REGION_KEY, region);
  } catch {
    // Abaikan jika storage diblokir browser
  }
}

export function loadPreferredRegion(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(PREFERRED_REGION_KEY);
  } catch {
    return null;
  }
}

export function subscribeBudgetPlanSession(listener: () => void): () => void {
  budgetPlanListeners.add(listener);
  return () => {
    budgetPlanListeners.delete(listener);
  };
}

export function getBudgetPlanCookieRaw(): string | null {
  if (typeof document === "undefined") return null;
  try {
    const cookies = document.cookie.split(";");
    for (const part of cookies) {
      const trimmed = part.trim();
      if (trimmed.startsWith(`${BUDGET_PLAN_COOKIE_KEY}=`)) {
        return decodeURIComponent(
          trimmed.slice(BUDGET_PLAN_COOKIE_KEY.length + 1),
        );
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function getBudgetPlanServerSnapshot(): undefined {
  return undefined;
}

export function parseBudgetPlanSession(
  raw: string | null | undefined,
): BudgetPlanState | null {
  if (!raw) return null;
  try {
    const json: unknown = JSON.parse(raw);
    const parsed = budgetPlannerSchema.safeParse(json);
    if (!parsed.success) return null;

    const preferences = parsed.data.preferences.filter((pref): pref is PlannerPreferenceId =>
      VALID_PREFERENCE_IDS.has(pref),
    );

    return {
      budget: parsed.data.budget,
      servings: parsed.data.servings,
      regionId: parsed.data.regionId,
      preferences,
    };
  } catch {
    return null;
  }
}

export function saveBudgetPlanSession(plan: BudgetPlanState): void {
  if (typeof document === "undefined") return;
  try {
    const serialized = encodeURIComponent(JSON.stringify(plan));
    // Session cookie (tanpa Max-Age/Expires): berlaku selama sesi browser aktif
    // dan otomatis terhapus saat browser ditutup.
    document.cookie = `${BUDGET_PLAN_COOKIE_KEY}=${serialized}; path=/; SameSite=Lax`;
    notifyBudgetPlanListeners();
  } catch {
    // Abaikan jika cookie diblokir browser
  }
}

export function clearBudgetPlanSession(): void {
  if (typeof document === "undefined") return;
  try {
    document.cookie = `${BUDGET_PLAN_COOKIE_KEY}=; path=/; Max-Age=0; SameSite=Lax`;
    notifyBudgetPlanListeners();
  } catch {
    // Abaikan jika cookie diblokir browser
  }
}
