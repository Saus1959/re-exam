import axios from "axios";
import { cookies } from "next/headers";

const http = axios.create({
  baseURL: process.env.API_URL ?? "http://localhost:4000",
  validateStatus: () => true, // never throw on 4xx/5xx; callers get null
});

/** Calls the Express API from a Server Component, forwarding the visitor's session cookie. */
export async function serverApi<T>(path: string, options: { method?: "GET" | "POST"; data?: unknown } = {}): Promise<T | null> {
  const cookie = (await cookies()).toString();
  try {
    const res = await http.request<T>({ url: path, method: options.method ?? "GET", data: options.data, headers: { cookie } });
    return res.status >= 200 && res.status < 300 ? res.data : null;
  } catch {
    return null;
  }
}
