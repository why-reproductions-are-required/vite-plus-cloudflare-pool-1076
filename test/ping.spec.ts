import { exports } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';

describe('web worker', () => {
  it('responds to /ping', async () => {
    const response = await exports.default.fetch('https://example.com/ping');

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
  });
});
