import { createHash, timingSafeEqual } from "crypto";

/** Compare two secrets without leaking which one is longer. */
export function keysMatch(provided: string, expected: string): boolean {
  const a = createHash("sha256").update(provided).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export function readApiKey(request: Request): string {
  const header = request.headers.get("authorization") ?? "";
  const bearer = header.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
  if (bearer) return bearer;
  return (request.headers.get("x-api-key") ?? "").trim();
}
