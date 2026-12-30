import { readFileSync } from 'fs-extra';
import { join } from 'path';
import { defineComponent } from 'vue';
// @ts-ignore
import packageJSON from '../../../package.json';
import type { LogEntry } from '../../lib/log';
import type { ServerStatus } from '../../lib/server';

const REFRESH_INTERVAL = 1000;

type PanelStatus = ServerStatus & { savedPort: number };

interface ClientConfig {
    label: string;
    text: string;
}

function getClientConfigs(url: string): ClientConfig[] {
    const name = packageJSON.name;
    return [
        { label: 'Claude Code', text: `claude mcp add --transport http ${name} ${url}` },
        { label: 'JSON', text: JSON.stringify({ mcpServers: { [name]: { type: 'http', url } } }, null, 2) },
    ];
}

/** Operates the server in the main process. Closing the panel leaves the server as it is. */
export const ControlPanel = defineComponent({
    template: readFileSync(join(__dirname, '../../../static/template/vue/control-panel.html'), 'utf-8'),
    data() {
        return {
            status: null as PanelStatus | null,
            requestError: null as string | null,
            /** Port field; empty string when cleared. */
            port: null as number | string | null,
            copied: null as string | null,
            timer: undefined as ReturnType<typeof setInterval> | undefined,
        };
    },
    computed: {
        statusText(): string {
            if (!this.status) {
                return 'Status unavailable';
            }
            return this.status.runningPort === null ? 'Stopped' : `Running at ${this.url}`;
        },
        url(): string {
            const running = this.status ? this.status.runningPort : null;
            return `http://127.0.0.1:${running === null ? this.port : running}/mcp`;
        },
        clientConfigs(): ClientConfig[] {
            return this.port ? getClientConfigs(this.url) : [];
        },
        error(): string | null {
            return this.requestError || (this.status ? this.status.error : null);
        },
        /** Newest first, so new entries are visible without scrolling. */
        logs(): LogEntry[] {
            return this.status ? this.status.logs.slice().reverse() : [];
        },
    },
    mounted() {
        this.refresh();
        this.timer = setInterval(() => this.refresh(), REFRESH_INTERVAL);
    },
    beforeUnmount() {
        clearInterval(this.timer);
    },
    methods: {
        async refresh() {
            try {
                const status = await Editor.Message.request(packageJSON.name, 'query-status');
                this.status = status || null;
                if (status && this.port === null) {
                    this.port = status.savedPort;
                }
                this.requestError = status ? null : 'The extension did not respond. Try reloading it.';
            } catch (error) {
                this.status = null;
                this.requestError = `The extension did not respond: ${error instanceof Error ? error.message : error}`;
            }
        },
        start() {
            return this.operate('start-server', this.port);
        },
        stop() {
            return this.operate('stop-server');
        },
        clearLogs() {
            return this.operate('clear-logs');
        },
        async operate(message: string, ...args: any[]) {
            try {
                await Editor.Message.request(packageJSON.name, message, ...args);
            } catch {
                // The server records why it failed; refresh() shows it.
            }
            await this.refresh();
        },
        copy(config: ClientConfig) {
            Editor.Clipboard.write('text', config.text);
            this.copied = config.text;
        },
        formatTime(time: number): string {
            return new Date(time).toLocaleTimeString();
        },
    },
});
