
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/server.ts';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';

async function setup() {
    const dir = mkdtempSync(join(tmpdir(), 'eventora-auth-'));

    const { app, db } = createApp(
        join(dir, 'test.db'),
        'test-secret'
    );

    const server = app.listen(0);

    await new Promise<void>(resolve =>
        server.once('listening', resolve)
    );

    const port = (server.address() as AddressInfo).port;

    async function request(
        path: string,
        method = 'GET',
        body?: unknown,
        token?: string
    ) {
        const response = await fetch(
            `http://localhost:${port}/api${path}`,
            {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token || ''}`
                },
                ...(body !== undefined
                    ? { body: JSON.stringify(body) }
                    : {})
            }
        );

        return {
            status: response.status,
            data: await response.json()
        };
    }

    async function cleanup() {
        await new Promise<void>(resolve =>
            server.close(() => resolve())
        );

        db.close();
        rmSync(dir, { recursive: true, force: true });
    }

    return { request, cleanup };
}

test('rejects invalid email registration', async () => {
    const { request, cleanup } = await setup();

    try {
        const result = await request('/auth/register', 'POST', {
            email: 'invalid-email',
            password: 'password123'
        });

        assert.equal(result.status, 400);
    } finally {
        await cleanup();
    }
});

test('rejects weak password registration', async () => {
    const { request, cleanup } = await setup();

    try {
        const result = await request('/auth/register', 'POST', {
            email: 'user@example.test',
            password: '123'
        });

        assert.equal(result.status, 400);
    } finally {
        await cleanup();
    }
});

test('rejects incorrect login password', async () => {
    const { request, cleanup } = await setup();

    try {
        const registration = await request('/auth/register', 'POST', {
            email: 'user@example.test',
            password: 'password123'
        });

        assert.equal(registration.status, 201);

        const result = await request('/auth/login', 'POST', {
            email: 'user@example.test',
            password: 'wrong-password'
        });

        assert.equal(result.status, 401);
    } finally {
        await cleanup();
    }
});

test('rejects login for unknown user', async () => {
    const { request, cleanup } = await setup();

    try {
        const result = await request('/auth/login', 'POST', {
            email: 'unknown@example.test',
            password: 'password123'
        });

        assert.equal(result.status, 401);
    } finally {
        await cleanup();
    }
});

test('rejects invalid JWT token', async () => {
    const { request, cleanup } = await setup();

    try {
        const result = await request(
            '/events',
            'GET',
            undefined,
            'invalid-token'
        );

        assert.equal(result.status, 401);
    } finally {
        await cleanup();
    }
});

test('registration cannot grant admin privileges', async () => {
    const { request, cleanup } = await setup();

    try {
        const credentials = {
            email: 'user@example.test',
            password: 'password123'
        };

        const registration = await request(
            '/auth/register',
            'POST',
            { ...credentials, role: 'admin' }
        );

        assert.equal(registration.status, 201);

        const login = await request(
            '/auth/login',
            'POST',
            credentials
        );

        assert.equal(login.status, 200);
        assert.equal(login.data.role, 'user');
    } finally {
        await cleanup();
    }
});
