import { REGION_OPTIONS } from "@/data/auth.mock";
import type { RegionOption } from "@/types/auth";

export interface BrowserCoordinates {
  readonly latitude: number;
  readonly longitude: number;
}

export function findNearestRegion(
  latitude: number,
  longitude: number,
): RegionOption {
  let nearest = REGION_OPTIONS[0];
  let shortestDistance = Number.POSITIVE_INFINITY;

  for (const option of REGION_OPTIONS) {
    const dLat = option.lat - latitude;
    const dLng = option.lng - longitude;
    const distanceSq = dLat * dLat + dLng * dLng;

    if (distanceSq < shortestDistance) {
      shortestDistance = distanceSq;
      nearest = option;
    }
  }

  return nearest;
}

export function getRegionLabel(regionValue: string): string {
  return (
    REGION_OPTIONS.find((option) => option.value === regionValue)?.label ??
    regionValue
  );
}

export function requestBrowserLocation(): Promise<BrowserCoordinates> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      reject(new Error("UNSUPPORTED"));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          reject(new Error("DENIED"));
          return;
        }
        reject(new Error("UNAVAILABLE"));
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000,
      },
    );
  });
}
