import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
let cached:
  | {
      generation: string;
      assets: { path: string; sha256: string; type: string }[];
    }
  | undefined;
export async function GET() {
  if (process.env.NODE_ENV !== 'production')
    return NextResponse.json(
      { message: 'Shell offline disiapkan dari build produksi.' },
      { status: 409 },
    );
  if (!cached) {
    const directory = path.resolve(
      process.cwd(),
      process.env.NEXT_DIST_DIR ?? '.next',
      'static',
    );
    const files = await readdir(directory, {
      recursive: true,
      withFileTypes: true,
    });
    const assets = [];
    for (const entry of files) {
      if (!entry.isFile() || entry.name.endsWith('.map')) continue;
      const absolute = path.join(entry.parentPath, entry.name);
      const relative = path
        .relative(directory, absolute)
        .split(path.sep)
        .join('/');
      const bytes = await readFile(absolute);
      const extension = path.extname(entry.name);
      const type =
        extension === '.js'
          ? 'application/javascript'
          : extension === '.css'
            ? 'text/css'
            : extension === '.webp'
              ? 'image/webp'
              : extension === '.ttf'
              ? 'font/ttf'
              : extension === '.woff2'
              ? 'font/woff2'
              : extension === '.woff'
                ? 'font/woff'
                : 'application/octet-stream';
      assets.push({
        path: `/_next/static/${relative}`,
        sha256: createHash('sha256').update(bytes).digest('hex'),
        type,
      });
    }
    assets.sort((a, b) => a.path.localeCompare(b.path));
    cached = {
      generation: createHash('sha256')
        .update(JSON.stringify(assets))
        .digest('hex'),
      assets,
    };
  }
  return NextResponse.json(cached, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
