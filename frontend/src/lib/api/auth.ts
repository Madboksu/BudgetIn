import {
  authMeResponseSchema,
  authMutationResponseSchema,
  type AuthUser,
} from "@/lib/schemas";

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface ErrorPayload {
  error?: string;
}

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as ErrorPayload;
    if (typeof data.error === "string" && data.error.trim().length > 0) {
      return data.error;
    }
  } catch {
    // Abaikan jika respons bukan JSON
  }

  if (response.status >= 500) {
    return "Server backend tidak merespons. Pastikan server Go sedang berjalan.";
  }

  return "Permintaan gagal diproses. Silakan coba lagi.";
}

async function apiRequest(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  try {
    return await fetch(path, {
      ...init,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError(
      "Tidak dapat terhubung ke server backend. Pastikan API Go berjalan di port 8080.",
      0,
    );
  }
}

export interface LoginPayload {
  readonly email: string;
  readonly password: string;
  readonly remember_me: boolean;
}

export interface RegisterPayload {
  readonly name: string;
  readonly email: string;
  readonly password: string;
}

export async function loginUser(payload: LoginPayload): Promise<AuthUser> {
  const response = await apiRequest("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new ApiError(await parseErrorMessage(response), response.status);
  }

  const json: unknown = await response.json();
  const parsed = authMutationResponseSchema.safeParse(json);
  if (!parsed.success) {
    throw new ApiError("Format respons login tidak valid.", response.status);
  }

  return parsed.data.user;
}

export async function registerUser(
  payload: RegisterPayload,
): Promise<AuthUser> {
  const response = await apiRequest("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new ApiError(await parseErrorMessage(response), response.status);
  }

  const json: unknown = await response.json();
  const parsed = authMutationResponseSchema.safeParse(json);
  if (!parsed.success) {
    throw new ApiError(
      "Format respons registrasi tidak valid.",
      response.status,
    );
  }

  return parsed.data.user;
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  const response = await apiRequest("/api/v1/auth/me", {
    method: "GET",
    cache: "no-store",
  });

  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    return null;
  }

  const json: unknown = await response.json();
  const parsed = authMeResponseSchema.safeParse(json);
  if (!parsed.success) {
    return null;
  }

  return parsed.data.user;
}

export async function logoutUser(): Promise<void> {
  const response = await apiRequest("/api/v1/auth/logout", {
    method: "POST",
  });

  if (!response.ok) {
    throw new ApiError(await parseErrorMessage(response), response.status);
  }
}
