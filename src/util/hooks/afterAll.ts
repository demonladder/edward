interface AfterHook {
    callback: () => void | Promise<void>;
}

export const afterAllHooks: AfterHook[] = [];

export function afterAll(callback: () => void | Promise<void>) {
    afterAllHooks.push({
        callback,
    });
}
