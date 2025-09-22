import { codeFrameColumns } from '@babel/code-frame';
import chalk from 'chalk';
import fs from 'fs';

export function indentText(text: string | string[], spaces: number): string {
    if (typeof text === 'string') return indentText(text.split('\n'), spaces);

    const INDENT = Array.from({ length: spaces }, () => ' ').join('');
    return text.map((line) => INDENT + line).join('\n');
}

export function stackToCodeFrame(stack: string) {
    const internalStack = removeExternalStackLines(stack);
    const [_, fileName, line, column] = internalStack.split(/\n/)[1]?.match(/\((.+):(\d+):(\d+)\)/) ?? [];

    if (fileName && line && column) {
        const file = fs.readFileSync(fileName, 'utf8');
        return (
            codeFrameColumns(
                file,
                {
                    start: { line: parseInt(line), column: parseInt(column) },
                },
                {
                    highlightCode: true,
                },
            ) + '\n'
        );
    }
}

function removeExternalStackLines(stack: string) {
    return stack
        .split('\n')
        .filter((line) => {
            if (/\(file:/.test(line)) return false;
            if (/\(node:/.test(line)) return false;
            if (/node_modules/.test(line)) return false;
            return true;
        })
        .join('\n');
}
