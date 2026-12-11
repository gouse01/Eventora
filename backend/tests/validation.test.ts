
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/server.ts';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AddressInfo } from 'node:net';

test('malformed JSON returns 400 with a clear error', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'eventora-'));

    const { app, db } = createApp(
        join(dir, 'test.db'),
        'test-secret'
    );

    const server = app.listen(0);

    try {
        await new Promise<void>(resolve =>
            server.once('listening', resolve)
        );

        const port = (server.address() as AddressInfo).port;

        const response = await fetch(
            `http://localhost:${port}/api/auth/register`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: '{"email":'
            }
        );

        const data = await response.json();

        assert.equal(response.status, 400);
        assert.equal(data.error, 'Invalid JSON request body');

    } finally {
        await new Promise<void>(resolve =>
            server.close(() => resolve())
        );

        db.close();
        rmSync(dir, { recursive: true, force: true });
    }
});
