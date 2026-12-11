
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/server.ts';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';

async function setup() {
    const dir = mkdtempSync(join(tmpdir(), 'eventora-events-'));

    process.env.ADMIN_EMAIL = 'admin@example.test';
    process.env.ADMIN_PASSWORD = 'test-password';

    const { app, db } = createApp(
        join(dir, 'test.db'),
        'test-secret'
    );

    const server = app.listen(0);

    await new Promise<void>(resolve =>
        server.once('listening', resolve)
    );

    const port = (server.address() as AddressInfo).port;

    async function req(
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
            data: response.status === 204
                ? null
                : await response.json()
        };
    }

    async function loginUser(email: string) {
        const credentials = {
            email,
            password: 'test-password'
        };

        assert.equal(
            (await req('/auth/register', 'POST', credentials)).status,
            201
        );

        const login = await req(
            '/auth/login', 'POST', credentials
        );

        assert.equal(login.status, 200);
        return login.data.token;
    }

    const adminLogin = await req('/auth/login', 'POST', {
        email: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD
    });

    assert.equal(adminLogin.status, 200);

    const admin = adminLogin.data.token;
    const user = await loginUser('user@example.test');

    async function createEvent(overrides = {}) {
        const result = await req('/events', 'POST', {
            code: 'EVT1',
            name: 'Tech Conference',
            venue: 'Hyderabad',
            category: 'Technology',
            date: new Date(Date.now() + 86400000).toISOString(),
            price: 50000,
            seats: 10,
            ...overrides
        }, admin);

        assert.equal(result.status, 201);
        return result.data;
    }

    async function cleanup() {
        await new Promise<void>(resolve =>
            server.close(() => resolve())
        );

        db.close();
        rmSync(dir, { recursive: true, force: true });
    }

    return {
        req, admin, user, createEvent, loginUser, cleanup
    };
}

test('admin can update event details', async () => {
    const s = await setup();

    try {
        const event = await s.createEvent();

        const result = await s.req(
            `/events/${event.id}`,
            'PUT',
            { name: 'Updated Conference', price: 60000 },
            s.admin
        );

        assert.equal(result.status, 200);
        assert.equal(result.data.name, 'Updated Conference');
        assert.equal(result.data.price, 60000);
        assert.equal(result.data.seats, 10);
    } finally {
        await s.cleanup();
    }
});

test('admin can delete an unbooked event', async () => {
    const s = await setup();

    try {
        const event = await s.createEvent();

        const result = await s.req(
            `/events/${event.id}`,
            'DELETE',
            undefined,
            s.admin
        );

        assert.equal(result.status, 204);

        const events = await s.req(
            '/events', 'GET', undefined, s.user
        );

        assert.equal(events.data.length, 0);
    } finally {
        await s.cleanup();
    }
});

test('admin can add seats and invalid counts are rejected', async () => {
    const s = await setup();

    try {
        const event = await s.createEvent();

        for (const seats of [0, -1, 1.5, '5']) {
            const result = await s.req(
                `/events/${event.id}/add-seats`,
                'POST',
                { seats },
                s.admin
            );

            assert.equal(result.status, 400);
        }

        const result = await s.req(
            `/events/${event.id}/add-seats`,
            'POST',
            { seats: 5 },
            s.admin
        );

        assert.equal(result.status, 200);
        assert.equal(result.data.seats, 15);
    } finally {
        await s.cleanup();
    }
});

test('search filters events by name, venue, category and price', async () => {
    const s = await setup();

    try {
        await s.createEvent();

        await s.createEvent({
            code: 'EVT2',
            name: 'Music Festival',
            venue: 'Vijayawada',
            category: 'Music',
            price: 100000
        });

        for (const query of [
            'name=tech',
            'venue=hyderabad',
            'category=technology',
            'minPrice=40000&maxPrice=60000'
        ]) {
            const result = await s.req(
                `/events/search?${query}`,
                'GET',
                undefined,
                s.user
            );

            assert.equal(result.status, 200);
            assert.equal(result.data.length, 1);
            assert.equal(result.data[0].code, 'EVT1');
        }
    } finally {
        await s.cleanup();
    }
});

test('booking preserves original price after event update', async () => {
    const s = await setup();

    try {
        const event = await s.createEvent();

        const booking = await s.req(
            `/events/${event.id}/book`,
            'POST',
            { tickets: 2 },
            s.user
        );

        assert.equal(booking.status, 201);
        assert.equal(booking.data.total, 100000);

        const update = await s.req(
            `/events/${event.id}`,
            'PUT',
            { price: 80000 },
            s.admin
        );

        assert.equal(update.status, 200);

        const history = await s.req(
            '/bookings/me', 'GET', undefined, s.user
        );

        assert.equal(history.data[0].total, 100000);
    } finally {
        await s.cleanup();
    }
});

test('users cannot view another user booking history', async () => {
    const s = await setup();

    try {
        const secondUser = await s.loginUser(
            'second@example.test'
        );

        const event = await s.createEvent();

        const booking = await s.req(
            `/events/${event.id}/book`,
            'POST',
            { tickets: 2 },
            s.user
        );

        assert.equal(booking.status, 201);

        const history = await s.req(
            '/bookings/me', 'GET', undefined, secondUser
        );

        assert.equal(history.status, 200);
        assert.equal(history.data.length, 0);
    } finally {
        await s.cleanup();
    }
});

test('event with booking history cannot be deleted', async () => {
    const s = await setup();

    try {
        const event = await s.createEvent();

        const booking = await s.req(
            `/events/${event.id}/book`,
            'POST',
            { tickets: 1 },
            s.user
        );

        assert.equal(booking.status, 201);

        const result = await s.req(
            `/events/${event.id}`,
            'DELETE',
            undefined,
            s.admin
        );

        assert.equal(result.status, 409);
    } finally {
        await s.cleanup();
    }
});

test('concurrent bookings cannot oversell available seats', async () => {
    const s = await setup();

    try {
        const event = await s.createEvent({ seats: 5 });

        const results = await Promise.all([
            s.req(`/events/${event.id}/book`,
                'POST', { tickets: 4 }, s.user),

            s.req(`/events/${event.id}/book`,
                'POST', { tickets: 4 }, s.user)
        ]);

        const statuses = results.map(r => r.status).sort();

        assert.deepEqual(statuses, [201, 400]);

        const events = await s.req(
            '/events', 'GET', undefined, s.user
        );

        assert.equal(events.data[0].seats, 1);
    } finally {
        await s.cleanup();
    }
});
