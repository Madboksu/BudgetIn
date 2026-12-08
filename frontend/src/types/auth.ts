export type {
  LoginFormValues,
  RegisterFormValues,
} from "@/lib/schemas/auth.schema";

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
