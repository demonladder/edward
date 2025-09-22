import type { BeforeHook } from './beforeAll.js';

export const beforeEachHooks: BeforeHook[] = [];

export function beforeEach(callback: () => void | Promise<void>) {
    beforeEachHooks.push({
        callback,
    });
}
