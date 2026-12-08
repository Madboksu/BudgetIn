const PREFERRED_REGION_KEY = "budgetin:preferred_region";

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
