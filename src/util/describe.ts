export interface SuiteContext {}

export interface Suite {
    name: string;
    build: (ctx: SuiteContext) => void | Promise<void>;
}

export const suites: Suite[] = [];

export function describe(label: string, callback: (ctx: SuiteContext) => void | Promise<void>) {
    suites.push({
        name: label,
        build: callback,
    });
}

export function context(label: string, callback: (ctx: SuiteContext) => void | Promise<void>) {
    return describe(label, callback);
}
