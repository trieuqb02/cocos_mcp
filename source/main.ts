// @ts-ignore
import packageJSON from '../package.json';
import { clearLogs, log } from './lib/log';
import { queryStatus, startServer, stopServer } from './lib/server';

const DEFAULT_PORT = packageJSON.contributions.profile.project.port.default;
let savedPort: number | null = null;

async function getSavedPort(): Promise<number> {
    if (savedPort === null) {
        try {
            savedPort = (await Editor.Profile.getProject(packageJSON.name, 'port')) || DEFAULT_PORT;
        } catch (error) {
            log('error', `could not read the saved port, using ${DEFAULT_PORT}: ${error}`);
            savedPort = DEFAULT_PORT;
        }
    }
    return savedPort as number;
}

/**
 * @en Registration method for the main process of Extension
 */
export const methods: { [key: string]: (...any: any) => any } = {
    openPanel() {
        Editor.Panel.open(packageJSON.name);
    },

    async reloadExtension() {
        const path = Editor.Package.getPath(packageJSON.name);
        if (!path) {
            return;
        }

        try {
            await Editor.Package.disable(path);
            await Editor.Package.unregister(path);
            await Editor.Package.register(path);
            await Editor.Package.enable(path);
            await Editor.Message.request('scene', 'soft-reload');
            console.log('[cocos-mcp] reloaded');
        } catch (error) {
            console.error('[cocos-mcp] reload failed', error);
        }

    },

    /** Starts on the given port and saves it for this project, or on the saved port if none is given. */
    async startServer(port?: number) {
        const saved = await getSavedPort();
        await startServer(port === undefined ? saved : port);
        const { runningPort } = queryStatus();
        if (runningPort === null || runningPort === saved) {
            return;
        }
        savedPort = runningPort;
        try {
            await Editor.Profile.setProject(packageJSON.name, 'port', runningPort);
        } catch (error) {
            log('error', `could not save the port: ${error}`);
        }
    },

    stopServer,
    clearLogs,

    async queryStatus() {
        return { ...queryStatus(), savedPort: await getSavedPort() };
    },
};

/**
 * @en Method Triggered on Extension Startup
 */
export function load() {

}

/**
 * @en Method triggered when uninstalling the extension
 */
export function unload() {
    return stopServer();
}
