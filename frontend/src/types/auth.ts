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
  readonly region: string;
  readonly acceptTerms: boolean;
}
