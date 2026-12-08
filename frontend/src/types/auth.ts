export type AuthPanelTone = "dark" | "brand";

export interface AuthPanelContent {
  readonly tone: AuthPanelTone;
  readonly eyebrow: string;
  readonly headlineLines: readonly string[];
  readonly visual: {
    readonly src: string;
    readonly alt: string;
    readonly width: number;
    readonly height: number;
  };
}

export interface RegionOption {
  readonly value: string;
  readonly label: string;
  readonly lat: number;
  readonly lng: number;
}

export type LocationPermissionStatus =
  | "idle"
  | "requesting"
  | "granted"
  | "denied"
  | "unsupported";

export interface LocationSelection {
  readonly status: LocationPermissionStatus;
  readonly region: string;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly detectedLabel: string | null;
  readonly errorMessage: string | null;
}

export interface LoginFormValues {
  readonly identifier: string;
  readonly password: string;
  readonly rememberMe: boolean;
}

export interface RegisterFormValues {
  readonly fullName: string;
  readonly email: string;
  readonly password: string;
  readonly confirmPassword: string;
  readonly acceptTerms: boolean;
}
