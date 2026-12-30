import { createServer, IncomingMessage, Server, ServerResponse } from 'http';
import { Socket } from 'net';
// @ts-ignore
import packageJSON from '../../package.json';
import { getLogs, log, LogEntry } from './log';
import { handleMessage, INVALID_REQUEST, isSupportedVersion, PARSE_ERROR } from './protocol';

export interface ServerStatus {
    /** Port in use, or null when stopped. */
    runningPort: number | null;
    /** Why the last start failed, or null. */
    error: string | null;
    logs: LogEntry[];
}

/** Local only: the server must not be reachable from the network. */
const HOST = '127.0.0.1';
const PATH = '/mcp';
const MAX_BODY_BYTES = 4 * 1024 * 1024;

const serverInfo = { name: packageJSON.name, version: packageJSON.version };
const sockets = new Set<Socket>();
let server: Server | null = null;
let runningPort: number | null = null;
let startError: string | null = null;
/** Start and stop calls run one after another, so they cannot overlap. */
let queue: Promise<void> = Promise.resolve();

/** Starts accepting MCP clients. Does nothing if already started; rejects if the port cannot be used. */
export function startServer(port: number): Promise<void> {
    return enqueue(async () => {
        if (server) {
            return;
        }
        startError = null;
        try {
            if (!Number.isInteger(port) || port < 1 || port > 65535) {
                throw new Error('The port must be a whole number from 1 to 65535.');
            }
            server = await listen(port);
            runningPort = port;
        } catch (error) {
            startError = error instanceof Error ? error.message : String(error);
            log('error', `server failed to start: ${startError}`);
            throw error;
        }
        log('info', `server started on port ${port}`);
    });
}

/** Closes all connections and stops. Does nothing if not started. */
export function stopServer(): Promise<void> {
    return enqueue(async () => {
        const current = server;
        if (!current) {
            return;
        }
        server = null;
        runningPort = null;
        await new Promise<void>((resolve) => {
            current.close(() => resolve());
            sockets.forEach((socket) => socket.destroy());
        });
        log('info', 'server stopped');
    });
}

export function queryStatus(): ServerStatus {
    return { runningPort, error: startError, logs: getLogs() };
}

function enqueue(task: () => Promise<void>): Promise<void> {
    const result = queue.then(task);
    queue = result.catch(() => undefined);
    return result;
}

function listen(port: number): Promise<Server> {
    return new Promise((resolve, reject) => {
        const candidate = createServer(handleRequest);
        candidate.on('connection', (socket) => {
            sockets.add(socket);
            socket.on('close', () => sockets.delete(socket));
        });
        candidate.once('error', (error: NodeJS.ErrnoException) => {
            reject(error.code === 'EADDRINUSE'
                ? new Error(`Port ${port} is already in use. Choose another port, or stop the program using it.`)
                : error);
        });
        candidate.listen(port, HOST, () => {
            candidate.on('error', (error) => log('error', `server error: ${error.message}`));
            resolve(candidate);
        });
    });
}

/** MCP Streamable HTTP without sessions or server-sent streams: each POST carries one message and gets its reply. */
function handleRequest(request: IncomingMessage, response: ServerResponse) {
    const rejection = checkRequest(request);
    if (rejection) {
        response.writeHead(rejection, rejection === 405 ? { Allow: 'POST' } : {}).end();
        request.resume();
        return;
    }

    const chunks: Buffer[] = [];
    let size = 0;
    request.on('error', (error) => log('error', `request error: ${error.message}`));
    request.on('data', (chunk: Buffer) => {
        size += chunk.length;
        if (size <= MAX_BODY_BYTES) {
            chunks.push(chunk);
        } else if (!response.headersSent) {
            chunks.length = 0;
            response.writeHead(413, { Connection: 'close' }).end();
        }
    });
    request.on('end', () => {
        if (response.headersSent) {
            return;
        }
        const reply = handleMessage(Buffer.concat(chunks).toString('utf8'), serverInfo);
        if (!reply) {
            response.writeHead(202).end();
            return;
        }
        const code = reply.error?.code;
        const status = code === PARSE_ERROR || code === INVALID_REQUEST ? 400 : 200;
        response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(reply));
    });
}

/** Returns the HTTP status to reject the request with, or null to accept it. */
function checkRequest(request: IncomingMessage): number | null {
    // Browsers send Origin. Refusing other sites stops web pages from reaching the editor.
    const origin = request.headers.origin;
    if (origin !== undefined && !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        return 403;
    }
    if ((request.url || '').split('?')[0] !== PATH) {
        return 404;
    }
    if (request.method !== 'POST') {
        return 405;
    }
    // Also forces browsers to ask permission first, which this server never grants.
    if (!/^application\/json\s*(;|$)/i.test(request.headers['content-type'] || '')) {
        return 415;
    }
    const version = request.headers['mcp-protocol-version'];
    return version === undefined || isSupportedVersion(version) ? null : 400;
}
