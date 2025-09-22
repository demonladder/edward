#!/usr/bin/env node

import { suites, type Suite, type SuiteContext } from './util/describe.js';
import { tests } from './util/it.js';
import chalk from 'chalk';
import { beforeAllHooks } from './util/hooks/beforeAll.js';
import { afterAllHooks } from './util/hooks/afterAll.js';
import { program } from 'commander';
import { beforeEachHooks } from './util/hooks/beforeEach.js';
import { indentText, stackToCodeFrame } from './util/message-utils.js';
import { glob } from 'glob';
import path from 'path';
import slash from 'slash';

program.option('-T, --tests <glob>', 'Glob to discover tests', 'src/tests/**/*.spec.ts');
program.option('-E, --exclude <glob>', 'Glob of files to ignore');
program.option('-F, --fixture-name <name>', 'The name of the fixture file', 'fixtures.js');
program.parse();
const options = program.opts();

const testFiles = await glob(options.tests, { ignore: options.exclude });
for (const testFile of testFiles) {
    await import(
        slash('.\\' + path.relative(import.meta.dirname, path.join(process.cwd(), testFile)).replace('.ts', '.js'))
    );
}

let suiteContext: SuiteContext;
let shutdownCallback = () => {};
try {
    const fixturePath = slash(path.relative(import.meta.dirname, path.join(process.cwd(), options.fixtureName)));
    const fixtures = await import(fixturePath);
    if (fixtures.createContext && typeof fixtures.createContext === 'function') suiteContext = fixtures.createContext();
    if (fixtures.onShutdown && typeof fixtures.onShutdown === 'function') shutdownCallback = fixtures.onShutdown;
} catch (error) {
    console.error(error);
}

const startTime = Date.now();

let totalTests = 0;
let passes = 0;

const ancestorNames: string[] = [];
async function runSuite(suite: Suite) {
    const testsCopy = [...tests];
    const beforeHooksCopy = [...beforeAllHooks];
    const beforeEachHooksCopy = [...beforeEachHooks];
    const afterHooksCopy = [...afterAllHooks];
    tests.splice(0);
    beforeAllHooks.splice(0);
    beforeEachHooks.splice(0);
    afterAllHooks.splice(0);
    ancestorNames.push(suite.name);

    const preSuiteCount = suites.length;
    suite.build(suiteContext);
    const newSuites = suites.splice(preSuiteCount, suites.length - preSuiteCount);

    let hasFails = false;
    try {
        for (const beforeHook of beforeAllHooks) {
            await beforeHook.callback();
        }

        for (const newSuite of newSuites) {
            if (await runSuite(newSuite)) hasFails = true;
        }

        for (const test of tests) {
            for (const beforeEachHook of beforeEachHooks) {
                await beforeEachHook.callback();
            }

            try {
                totalTests++;
                await test.callback();
                passes++;
            } catch (err) {
                console.log(chalk.bold.redBright(`  ● ${ancestorNames.join(' › ')} › ${test.name}\n`));
                throw err;
            }
        }

        for (const afterHook of afterAllHooks) {
            await afterHook.callback();
        }
    } catch (err) {
        if (err instanceof Error) {
            console.log('    ' + err.message + '\n');
            if (err.stack) {
                const codeFrame = stackToCodeFrame(err.stack);
                if (codeFrame) console.log(indentText(codeFrame, 4));
            }
        }

        hasFails = true;
    }

    tests.splice(0); // Remove this suite's tests
    beforeAllHooks.splice(0);
    beforeEachHooks.splice(0);
    afterAllHooks.splice(0);
    testsCopy.forEach((test) => tests.push(test)); // Add copied tests back
    beforeHooksCopy.forEach((hook) => beforeAllHooks.push(hook));
    beforeEachHooksCopy.forEach((hook) => beforeEachHooks.push(hook));
    afterHooksCopy.forEach((hook) => afterAllHooks.push(hook));
    ancestorNames.pop();

    return hasFails;
}

while (suites.length > 0) {
    const suite = suites.pop();
    if (!suite) break;

    const failed = await runSuite(suite);

    if (!failed) console.log(chalk.bold.bgGreenBright.white(' PASS '), chalk.blue(suite.name) + '\n');
    else console.log(chalk.bold.bgRedBright(' FAIL '), chalk.blue(suite.name) + '\n');
}

const failed = totalTests - passes;
const elapsedTime = Date.now() - startTime;

console.log(
    chalk.bold('Tests: ') +
        (failed > 0 ? chalk.bold.redBright(`${failed} failed`) + ', ' : '') +
        (passes > 0 ? chalk.bold.greenBright(`${passes} passed`) + ', ' : '') +
        `${totalTests} total`,
);
console.log(chalk.bold('Time: '), (elapsedTime / 1000).toFixed(3), 's');

shutdownCallback();
