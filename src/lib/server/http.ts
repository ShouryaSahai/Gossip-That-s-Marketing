import { NextResponse } from 'next/server';
import type { ApiErrorResponse } from '../contracts';

// every error is { error: "a friendly lowercase sentence", code } so the screens can show `error` as is
export type Fail = { ok: false; status: number; code: NonNullable<ApiErrorResponse['code']>; error: string };
export const fail = (status: number, code: Fail['code'], error: string): Fail => ({ ok: false, status, code, error });

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}
export function failed(f: Fail) {
  const body: ApiErrorResponse = { error: f.error, code: f.code };
  return json(body, f.status);
}
export async function body(req: Request): Promise<Record<string, unknown>> {
  try {
    const text = await req.text();
    if (text.length > 8000) return {};
    const b = JSON.parse(text);
    return b && typeof b === 'object' ? b : {};
  } catch {
    return {};
  }
}
export const tooMany = () =>
  failed(fail(429, 'RATE_LIMITED', "that's a lot at once. give it a few minutes."));
export function oops(e: unknown) {
  console.error(e);
  return failed(fail(500, 'SERVER_ERROR', 'something jammed on our side. try again.'));
}

/** the public origin for links: the configured site url, else the origin of this request */
export function originOf(req: Request): string {
  const env = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (env) return env.replace(/\/+$/, '');
  const proto = req.headers.get('x-forwarded-proto');
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  if (host) return `${proto || (host.startsWith('localhost') || host.startsWith('127.') ? 'http' : 'https')}://${host}`;
  return new URL(req.url).origin;
}
