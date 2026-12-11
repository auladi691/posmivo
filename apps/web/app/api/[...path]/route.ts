import { NextRequest, NextResponse } from 'next/server';

async function proxy(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  const platform = path[0] === 'platform';
  const platformLogout = request.method === 'POST' && path.join('/') === 'platform/logout';
  const sessionCookie = platform ? 'pos_platform_session' : 'pos_session';
  if (request.method !== 'GET') {
    const origin = request.headers.get('origin');
    const forwardedHost = request.headers.get('x-forwarded-host');
    const host = forwardedHost ?? request.headers.get('host');
    const proto = request.headers.get('x-forwarded-proto') ?? 'https';
    const forwardedOrigin = host ? `${proto}://${host}` : undefined;
    if (
      origin &&
      origin !== request.nextUrl.origin &&
      origin !== forwardedOrigin &&
      origin !== process.env.WEB_ORIGIN
    )
      return NextResponse.json(
        { message: 'Origin tidak diizinkan.' },
        { status: 403 },
      );
  }
  const body = request.method === 'GET' ? undefined : await request.text();
  const headers: Record<string, string> = {};
  if (body) headers['Content-Type'] = 'application/json';
  const token = request.cookies.get(sessionCookie)?.value;
  if (token) headers.Authorization = `Bearer ${token}`;
  const terminalToken = platform ? undefined : request.cookies.get('pos_terminal')?.value;
  if (terminalToken) headers['X-Pos-Terminal'] = terminalToken;
  const key = request.headers.get('idempotency-key');
  if (key) headers['Idempotency-Key'] = key;
  try {
    const response = await fetch(
      `${process.env.API_URL ?? 'http://127.0.0.1:4000'}/v1/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`,
      {
        method: request.method,
        headers,
        body: body || undefined,
        cache: 'no-store',
        signal: AbortSignal.timeout(20000),
      },
    );
    const type = response.headers.get('content-type') ?? 'application/json';
    if (type.includes('application/json')) {
      const data = await response.json();
      const accessToken = platform ? data.platformToken : data.accessToken;
      const newTerminalToken = data.terminalToken;
      delete data.accessToken;
      delete data.platformToken;
      delete data.terminalToken;
      const result = NextResponse.json(data, { status: response.status });
      result.headers.set('Cache-Control', response.headers.get('cache-control') === 'private, no-store' ? 'private, no-store' : 'no-store');
      const accent =
        typeof data?.organization?.accentColor === 'string'
          ? data.organization.accentColor
          : typeof data?.organization?.settings?.accentColor === 'string'
            ? data.organization.settings.accentColor
            : typeof data?.settings?.accentColor === 'string'
              ? data.settings.accentColor
              : undefined;
      if (accent && /^#[0-9a-f]{6}$/i.test(accent.trim())) {
        result.cookies.set('pos_brand_accent', accent.trim().toLowerCase(), {
          httpOnly: false,
          sameSite: 'lax',
          secure: request.nextUrl.protocol === 'https:',
          path: '/',
          maxAge: 365 * 86400,
        });
      }
      if (newTerminalToken)
        result.cookies.set('pos_terminal', newTerminalToken, {
          httpOnly: true,
          sameSite: 'strict',
          secure: request.nextUrl.protocol === 'https:',
          path: '/',
          // A cleared or expired cookie requires owner activation again.
          maxAge: data.terminalExpiresIn ?? 400 * 86400,
        });
      if (data.code === 'TERMINAL_REQUIRED')
        result.cookies.delete('pos_terminal');
      if (accessToken)
        result.cookies.set(sessionCookie, accessToken, {
          httpOnly: true,
          sameSite: 'strict',
          secure: request.nextUrl.protocol === 'https:',
          path: '/',
          maxAge: platform ? 3600 : (data.expiresIn ?? 50400),
        });
      if (
        path.join('/') === 'auth/logout' ||
        (platformLogout && response.ok) ||
        // A late polling response can carry the old session after an outlet
        // switch. It must not erase the replacement HttpOnly cookie.
        (platform && (response.status === 401 || response.status === 403))
      ) result.cookies.delete(sessionCookie);
      return result;
    }
    return new NextResponse(await response.arrayBuffer(), {
      status: response.status,
      headers: {
        'Content-Type': type,
        'Content-Disposition':
          response.headers.get('content-disposition') ?? 'inline',
      },
    });
  } catch {
    const result = NextResponse.json(
      {
        message:
          'API tidak dapat dihubungi. Periksa koneksi dan coba lagi dengan permintaan yang sama.',
      },
      { status: 503 },
    );
    if (path.join('/') === 'auth/logout') result.cookies.delete('pos_session');
    return result;
  }
}
export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
