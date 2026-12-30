'use strict';
// Runs the compiled extension outside the editor, with a minimal Editor.Profile.
const { afterEach, before, beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');
const { createServer, connect } = require('node:net');
const { request } = require('node:http');

const main = require('../dist/main.js');
const { startServer, stopServer, queryStatus, clearLogs } = main.methods;
let port, saved;

globalThis.Editor = {
    Profile: {
        getProject: async () => saved,
        setProject: async (name, key, value) => { saved = value; },
    },
};

function occupyFreePort() {
    return new Promise((resolve) => {
        const blocker = createServer().listen(0, '127.0.0.1', () => resolve(blocker));
    });
}
const close = (server) => new Promise((resolve) => server.close(resolve));

before(async () => {
    const blocker = await occupyFreePort();
    port = blocker.address().port;
    await close(blocker);
});
beforeEach(() => { saved = undefined; });
afterEach(() => stopServer());

function send(body, { method = 'POST', path = '/mcp', headers = {} } = {}) {
    return new Promise((resolve, reject) => {
        const req = request({ host: '127.0.0.1', port, method, path, agent: false, headers: { 'Content-Type': 'application/json', ...headers } }, (res) => {
            let text = '';
            res.setEncoding('utf8').on('data', (data) => { text += data; });
            res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text, json: () => JSON.parse(text) }));
        });
        req.on('error', reject);
        req.end(typeof body === 'object' ? JSON.stringify(body) : body);
    });
}

const ping = { jsonrpc: '2.0', id: 'cờ', method: 'ping' };
const initialize = (protocolVersion) => ({
    jsonrpc: '2.0', id: 1, method: 'initialize',
    params: { protocolVersion, capabilities: {}, clientInfo: { name: 'test', version: '1' } },
});

function canConnect() {
    return new Promise((resolve) => {
        const socket = connect(port, '127.0.0.1');
        socket.once('connect', () => { socket.destroy(); resolve(true); });
        socket.once('error', () => resolve(false));
    });
}

test('completes the MCP handshake over HTTP', async () => {
    await startServer(port);
    const init = await send(initialize('2025-06-18'));
    assert.equal(init.status, 200);
    assert.match(init.headers['content-type'], /^application\/json/);
    const { result } = init.json();
    assert.equal(result.protocolVersion, '2025-06-18');
    assert.deepEqual(result.capabilities, {});
    assert.equal(result.serverInfo.name, 'cocos_mcp');
    const initialized = await send({ jsonrpc: '2.0', method: 'notifications/initialized' });
    assert.deepEqual([initialized.status, initialized.text], [202, '']);
    assert.deepEqual((await send(ping, { headers: { 'MCP-Protocol-Version': '2025-06-18' } })).json(), { jsonrpc: '2.0', id: 'cờ', result: {} });
    assert.equal((await queryStatus()).logs.at(-1).message, 'client connected: test');
});

test('offers the newest supported version when the requested one is unknown', async () => {
    await startServer(port);
    assert.equal((await send(initialize('1999-01-01'))).json().result.protocolVersion, '2025-11-25');
});

test('answers bad messages with errors and keeps working', async () => {
    await startServer(port);
    const outcomes = [];
    for (const body of ['not json', 'null', { jsonrpc: '2.0', id: 2, method: 'tools/list' }, ping]) {
        const reply = await send(body);
        outcomes.push([reply.status, reply.json().error?.code]);
    }
    assert.deepEqual(outcomes, [[400, -32700], [400, -32600], [200, -32601], [200, undefined]]);
});

test('rejects web pages and unsupported HTTP requests', async () => {
    await startServer(port);
    const status = async (options, body = ping) => (await send(body, options)).status;
    assert.equal(await status({ headers: { Origin: 'https://example.com' } }), 403);
    assert.equal(await status({ headers: { Origin: 'http://localhost.example.com' } }), 403);
    assert.equal(await status({ headers: { Origin: 'null' } }), 403);
    assert.equal(await status({ headers: { Origin: 'http://localhost:6274' } }), 200);
    assert.equal(await status({ headers: { 'Content-Type': 'text/plain' } }), 415);
    assert.equal(await status({ headers: { 'MCP-Protocol-Version': 'nope' } }), 400);
    assert.equal(await status({ path: '/other' }), 404);
    const get = await send(undefined, { method: 'GET' });
    assert.deepEqual([get.status, get.headers.allow], [405, 'POST']);
    assert.equal(await status({}, 'x'.repeat(4 * 1024 * 1024 + 1)), 413);
    assert.equal(await status({}), 200);
});

test('loading does not start the server; unloading stops it despite an open connection', async () => {
    main.load();
    assert.equal(await canConnect(), false);
    await startServer(port);
    const idle = connect(port, '127.0.0.1');
    await new Promise((resolve) => idle.once('connect', resolve));
    const closed = new Promise((resolve) => idle.once('close', resolve));
    idle.on('error', () => {});
    await main.unload();
    await closed;
    assert.equal(await canConnect(), false);
});

test('start and stop can be repeated and overlapped', async () => {
    await stopServer();
    await Promise.all([startServer(port), startServer(port), stopServer(), startServer(port)]);
    assert.equal((await send(ping)).status, 200);
});

test('start fails clearly when the port is taken, then recovers', async () => {
    const blocker = await occupyFreePort();
    const taken = blocker.address().port;
    await assert.rejects(startServer(taken), /already in use/);
    let status = await queryStatus();
    assert.equal(status.runningPort, null);
    assert.match(status.error, /already in use/);
    assert.equal(status.logs.at(-1).level, 'error');
    assert.notEqual(status.savedPort, taken);
    await close(blocker);
    await startServer(taken);
    status = await queryStatus();
    assert.deepEqual([status.runningPort, status.savedPort, status.error, saved], [taken, taken, null, taken]);
});

test('rejects invalid ports', async () => {
    for (const invalid of ['', 0, 70000, 1.5, null]) {
        await assert.rejects(startServer(invalid), /whole number/);
    }
});

test('keeps only the latest 200 log entries', (t) => {
    t.mock.method(console, 'log', () => {});
    const { log, getLogs } = require('../dist/lib/log.js');
    for (let i = 0; i < 250; i++) {
        log('info', `entry ${i}`);
    }
    assert.equal(getLogs().length, 200);
    assert.equal(getLogs().at(-1).message, 'entry 249');
});

test('clearing logs keeps the server running and later entries', async () => {
    await startServer(port);
    clearLogs();
    assert.deepEqual((await queryStatus()).logs, []);
    assert.equal((await queryStatus()).runningPort, port);
    await send(initialize('2025-11-25'));
    assert.deepEqual((await queryStatus()).logs.map((entry) => entry.message), ['client connected: test']);
});

test('every message in package.json has a handler', () => {
    const { messages } = require('../package.json').contributions;
    for (const { methods } of Object.values(messages)) {
        methods.forEach((name) => assert.equal(typeof main.methods[name], 'function', name));
    }
});
