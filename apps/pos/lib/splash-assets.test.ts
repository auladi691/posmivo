/// <reference types="node" />

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import animation from '../assets/splash-animation.json';

// Reads canvas size, loop count and frame durations straight from the WebP RIFF chunks.
function webpTiming(name: string) {
  const data = readFileSync(new URL(`../assets/${name}`, import.meta.url));
  const durations: number[] = [];
  let width = 0, height = 0, loops = -1;
  for (let i = 12; i < data.length; ) {
    const type = data.toString('ascii', i, i + 4);
    const size = data.readUInt32LE(i + 4);
    const body = i + 8;
    if (type === 'VP8X') {
      width = data.readUIntLE(body + 4, 3) + 1;
      height = data.readUIntLE(body + 7, 3) + 1;
    }
    if (type === 'ANIM') loops = data.readUInt16LE(body + 4);
    if (type === 'ANMF') durations.push(data.readUIntLE(body + 12, 3));
    i = body + size + (size & 1);
  }
  return { width, height, loops, durations };
}

describe('Android splash motion', () => {
  it.each([
    ['splash-ponsel-motion.webp', animation.portrait],
    ['splash-tablet-motion.webp', animation.landscape],
  ])('%s matches the declared canvas and has roughly 20 fps for at least 5 s', (name, canvas) => {
    const timing = webpTiming(name);
    const duration = timing.durations.reduce((sum, ms) => sum + ms, 0);
    expect({ width: timing.width, height: timing.height }).toEqual(canvas);
    expect(timing.loops).toBe(1);
    expect(timing.durations.length / (duration / 1000)).toBeGreaterThanOrEqual(19.5);
    expect(duration).toBe(animation.durationMs);
    expect(duration).toBeGreaterThanOrEqual(5000);
  });
});
