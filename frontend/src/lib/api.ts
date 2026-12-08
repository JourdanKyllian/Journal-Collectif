// En production, on cible le proxy Vercel (/api). En développement, on garde le backend local.
const API_BASE_URL =
  process.env.NODE_ENV === "production"
    ? "/api"
    : process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

const TENANT_STORAGE_KEY = "jc_web_tenant_slug";
const DEFAULT_TENANT = "collectif-chalonnais";

export const TenantStorage = {
  getTenant(): string {
    if (typeof window === "undefined") return DEFAULT_TENANT;
    return localStorage.getItem(TENANT_STORAGE_KEY) || DEFAULT_TENANT;
  },
  setTenant(slug: string): void {
    if (typeof window !== "undefined") {
      localStorage.setItem(TENANT_STORAGE_KEY, slug);
    }
  },
};

let refreshInFlight: Promise<boolean> | null = null;

async function tryRefreshSession(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/v1/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers: {
          "X-Journal": TenantStorage.getTenant(),
          "X-Client": "web",
        },
      });
      return res.ok;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

/**
 * Wrapper asynchrone pour l'API Fetch côté Web.
 * Injecte X-Journal, X-Client: web et transmet les cookies HttpOnly (credentials: 'include').
 */
export async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {},
  isRetry = false
): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set("X-Journal", TenantStorage.getTenant());
  headers.set("X-Client", "web");

  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const config: RequestInit = {
    ...options,
    headers,
    credentials: "include", // Indispensable pour les cookies HttpOnly
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, config);

  if (
    response.status === 401 &&
    !isRetry &&
    !endpoint.includes("/auth/login") &&
    !endpoint.includes("/auth/refresh")
  ) {
    const refreshed = await tryRefreshSession();
    if (refreshed) {
      return fetchApi<T>(endpoint, options, true);
    }
    throw new Error("Session expirée ou non autorisée.");
  }

  if (response.status === 401) {
    throw new Error("Session expirée ou non autorisée.");
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Erreur API: ${response.status}`);
  }

  return response.json();
}

/**
 * Résout une URL d'image pour l'affichage web :
 * - Si absolue (http:// ou https://) : renvoyée telle quelle.
 * - Si relative (/uploads/...) : renvoyée sous forme /uploads/... (relayée par le rewrite Next.js).
 */
export function resolveImageUrl(url?: string | null): string | null {
  if (!url || !url.trim()) return null;
  const clean = url.trim();
  if (
    clean.startsWith("http://") ||
    clean.startsWith("https://") ||
    clean.startsWith("data:") ||
    clean.startsWith("blob:")
  ) {
    return clean;
  }
  if (clean.startsWith("/uploads/") || clean.startsWith("/")) {
    return clean;
  }
  return `/uploads/${clean}`;
}
