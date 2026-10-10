import { NextRequest, NextResponse } from 'next/server';

async function proxy(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  if (request.method !== 'GET') {
    const origin = request.headers.get('origin');
    if (origin && origin !== request.nextUrl.origin)
      return NextResponse.json(
        { message: 'Origin tidak diizinkan.' },
        { status: 403 },
      );
  }
  const body = request.method === 'GET' ? undefined : await request.text();
  const headers: Record<string, string> = {};
  if (body) headers['Content-Type'] = 'application/json';
  const token = request.cookies.get('pos_session')?.value;
  if (token) headers.Authorization = `Bearer ${token}`;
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
      const accessToken = data.accessToken;
      delete data.accessToken;
      const result = NextResponse.json(data, { status: response.status });
      if (accessToken)
        result.cookies.set('pos_session', accessToken, {
          httpOnly: true,
          sameSite: 'strict',
          secure: request.nextUrl.protocol === 'https:',
          path: '/',
          maxAge: data.expiresIn ?? 43200,
        });
      if (path.join('/') === 'auth/logout' || response.status === 401)
        result.cookies.delete('pos_session');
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
    return NextResponse.json(
      {
        message:
          'API tidak dapat dihubungi. Periksa koneksi dan coba lagi dengan permintaan yang sama.',
      },
      { status: 503 },
    );
  }
}
export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const DELETE = proxy;
