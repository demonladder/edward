interface Test {
    name: string;
    callback: () => void | Promise<void>;
}

export const tests: Test[] = [];

export function it(testName: string, callback: () => void | Promise<void>) {
    tests.push({
        name: testName,
        callback,
    });
}
