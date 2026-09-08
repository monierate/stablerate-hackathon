import { env } from '$env/dynamic/private';

export interface ApiOptions<T = any> {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: T;
  headers?: Record<string, string>;
}

export interface ApiResponse<T = any> {
  success: boolean;
  status: number;
  data?: T;
  error?: string;
}

const BASE_URL =
  env.API_URL || "https://stablerate-currency-api-production.up.railway.app/core";

/**
 * API request helper
 */
export async function apiRequest<T = any, B = any>(
  endpoint: string,
  options: ApiOptions<B> = {},
  rawResponse: boolean = false
): Promise<ApiResponse<T>> {
  const { method = "GET", body, headers = {} } = options;

  const url = `${BASE_URL}${endpoint}`;

  const config: RequestInit = {
    method,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  };

  if (method !== "GET" && body) {
    config.body = JSON.stringify(body);
  }

  try {
    const response = await fetch(url, config);
    const status = response.status;
    const json = await response.json().catch(() => null);

    return {
      success: response.ok,
      status,
      data: rawResponse ? json : json?.data || json,
      error: response.ok ? undefined : json?.message || `Request failed: ${endpoint}`,
    };
  } catch (err: any) {
    return {
      success: false,
      status: 0,
      error: err.message || "Network error",
    };
  }
}
