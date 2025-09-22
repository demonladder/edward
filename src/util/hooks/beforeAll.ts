export interface BeforeHook {
    callback: () => void | Promise<void>;
}

export const beforeAllHooks: BeforeHook[] = [];

export function beforeAll(callback: () => void | Promise<void>) {
    beforeAllHooks.push({
        callback,
    });
}
