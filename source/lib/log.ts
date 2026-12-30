export interface LogEntry {
    id: number;
    time: number;
    level: 'info' | 'error';
    message: string;
}

const MAX_ENTRIES = 200;
const entries: LogEntry[] = [];
let nextId = 1;

/** Writes to the editor console and keeps the entry for the Control Panel. Never pass message contents or credentials. */
export function log(level: LogEntry['level'], message: string) {
    console[level === 'error' ? 'error' : 'log'](`[cocos-mcp] ${message}`);
    entries.push({ id: nextId++, time: Date.now(), level, message });
    if (entries.length > MAX_ENTRIES) {
        entries.shift();
    }
}

/** Latest entries, oldest first. */
export function getLogs(): LogEntry[] {
    return entries.slice();
}

/** Clears the entries kept for the Control Panel. The editor console is not affected. */
export function clearLogs() {
    entries.length = 0;
}
