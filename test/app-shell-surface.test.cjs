/* global __dirname */
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");

const css = readFileSync(path.join(__dirname, "../adl/adl.css"), "utf8");

test("app shells get a themed body background outside Linux and transparent windows", () => {
    const selector = "html:not(.adl-linux):not(.adl-transparent-window) body:has(.adl-app-shell)";
    const start = css.indexOf(selector);

    assert.notEqual(start, -1, "app shell body background fallback selector should exist");

    const block = css.slice(start, css.indexOf("}", start) + 1);

    assert.ok(block.includes("background-color: var(--standardBG)"), "fallback should use --standardBG");
    assert.ok(block.includes(":not(.adl-linux)"), "fallback should leave Linux surfaces alone");
    assert.ok(block.includes(":not(.adl-transparent-window)"), "fallback should preserve transparent macOS vibrancy");
});
