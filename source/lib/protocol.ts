import { log } from './log';

/** Newest first. 2025-03-26 is left out because it requires JSON-RPC batching. */
const PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2024-11-05'];

export const PARSE_ERROR = -32700;
export const INVALID_REQUEST = -32600;
const METHOD_NOT_FOUND = -32601;

export interface ServerInfo {
    name: string;
    version: string;
}

export interface Reply {
    jsonrpc: '2.0';
    id: unknown;
    result?: object;
    error?: { code: number; message: string };
}

export function isSupportedVersion(version: unknown): boolean {
    return PROTOCOL_VERSIONS.includes(version as string);
}

function failure(id: unknown, code: number, message: string): Reply {
    return { jsonrpc: '2.0', id, error: { code, message } };
}

/**
 * Handles one JSON-RPC message from an MCP client.
 * Returns the reply, or null when the message needs none.
 */
export function handleMessage(text: string, serverInfo: ServerInfo): Reply | null {
    let message: any;
    try {
        message = JSON.parse(text);
    } catch {
        return failure(null, PARSE_ERROR, 'Parse error');
    }

    if (!message || typeof message !== 'object' || Array.isArray(message) || message.jsonrpc !== '2.0') {
        return failure(null, INVALID_REQUEST, 'Invalid request');
    }
    if (typeof message.method !== 'string') {
        // The server sends no requests, so a response from the client can be ignored.
        const isResponse = 'result' in message || 'error' in message;
        return isResponse ? null : failure(message.id ?? null, INVALID_REQUEST, 'Invalid request');
    }
    if (message.id === undefined) {
        return null; // notification
    }

    switch (message.method) {
        case 'initialize': {
            const requested = message.params?.protocolVersion;
            log('info', `client connected: ${String(message.params?.clientInfo?.name ?? 'unknown').slice(0, 100)}`);
            const result = {
                protocolVersion: isSupportedVersion(requested) ? requested : PROTOCOL_VERSIONS[0],
                capabilities: {},
                serverInfo,
            };
            return { jsonrpc: '2.0', id: message.id, result };
        }
        case 'ping':
            return { jsonrpc: '2.0', id: message.id, result: {} };
        default:
            return failure(message.id, METHOD_NOT_FOUND, `Method not found: ${message.method}`);
    }
}
