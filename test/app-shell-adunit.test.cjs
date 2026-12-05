/* global __dirname */
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");

const css = readFileSync(path.join(__dirname, "../adl/adl.css"), "utf8");

test("the ad unit row owns the bottom safe-area inset", () => {
    assert.match(css, /\.adl-app-adunit\s*\{[^}]*padding-bottom:\s*var\(--saib\)/);
});

test("an empty ad unit gives the bottom inset back to the last visible row", () => {
    const selector = ".adl-app-has-adunit:not(:has(> .adl-app-adunit:not(:empty))) .adl-app-content";
    const start = css.indexOf(selector);

    assert.notEqual(start, -1, "empty-ad-unit fallback selector should exist");

    const block = css.slice(start, css.indexOf("}", start) + 1);

    assert.ok(block.includes(".adl-app-adunit") && block.includes(".adl-app-bottombar"), "fallback should cover content and bottom bar");
    assert.ok(block.includes("padding-bottom: var(--saib)"), "fallback should apply --saib");
});
