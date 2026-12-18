/* global __dirname */
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");

class Element extends EventTarget {
    constructor(tagName = "div", className = "") {
        super();
        this.tagName = tagName.toUpperCase();
        this._className = className;
        this.children = [];
        this.style = {};
        this.attributes = new Map();
        this.inert = false;
        const self = this;
        this.classList = {
            add(...names) {
                const current = new Set(self._className.split(/\s+/).filter(Boolean));
                for(const name of names) {
                    current.add(name);
                }
                self._className = Array.from(current).join(" ");
            },
            remove(...names) {
                const removeSet = new Set(names);
                self._className = self._className
                    .split(/\s+/)
                    .filter((name) => name && !removeSet.has(name))
                    .join(" ");
            },
            contains(name) {
                return self._className.split(/\s+/).includes(name);
            }
        };
    }

    get className() {
        return this._className;
    }

    set className(value) {
        this._className = String(value || "");
    }

    set innerHTML(value) {
        if(value === "") {
            this.children = [];
        }
        this._innerHTML = value;
    }

    get innerHTML() {
        return this._innerHTML || "";
    }

    appendChild(child) {
        child.parentNode = this;
        this.children.push(child);
        return child;
    }

    setAttribute(name, value) {
        this.attributes.set(name, String(value));
    }

    removeAttribute(name) {
        this.attributes.delete(name);
    }

    querySelector(selector) {
        if(selector.startsWith(".")) {
            const cls = selector.slice(1);
            for(const child of this.children) {
                if(child.classList.contains(cls)) {
                    return child;
                }
                const found = child.querySelector(selector);
                if(found) {
                    return found;
                }
            }
        }
        return null;
    }

    querySelectorAll() {
        return [];
    }

    getClientRects() {
        return [];
    }

    contains(node) {
        if(node === this) {
            return true;
        }
        return this.children.some((child) => child.contains(node));
    }

    focus() {}
}

function createADL() {
    const body = new Element("body");
    const source = readFileSync(path.join(__dirname, "../adl/adl.js"), "utf8")
        .replace(/^import .*;$/gm, "")
        .replace("export default {", "globalThis.adl = {")
        .replace(/^export /gm, "");

    const context = vm.createContext({
        window: { addEventListener() {}, innerWidth: 800, innerHeight: 360 },
        document: {
            body,
            activeElement: null,
            addEventListener() {},
            querySelectorAll: () => [],
            createElement(tag) {
                return new Element(tag);
            }
        },
        createClassedElement(tag, className, text, color, onclick) {
            const el = new Element(tag, className || "");
            if(text !== undefined && text !== null) {
                el.textContent = text;
            }
            if(onclick) {
                el.onclick = onclick;
            }
            return el;
        },
        rgbToHex() {},
        hexToRGB() {
            return { r: 0, g: 0, b: 0 };
        },
        distBetweenPoints() {
            return 0;
        },
        icons: {},
        setTimeout(fn) {
            return fn;
        }
    });

    vm.runInContext(source, context);
    return { body, adl: context.adl };
}

test("popup dialogs pin title and buttons and wrap body content in a scrollable container", () => {
    const { body, adl } = createADL();
    const custom = new Element("div", "custom-content");

    adl.showDialog({
        title: "Details",
        message: "Long message",
        input: { placeholder: "Name" },
        customElement: custom,
        buttons: [{ text: "Dismiss" }]
    });

    const host = body.children.find((child) => child.classList.contains("adl-overlay-host"));
    assert.ok(host);

    const dialog = host.children.find((child) => child.classList.contains("adl-dialog"));
    assert.ok(dialog);
    assert.equal(dialog.classList.contains("dialogPopup"), true);

    const inner = dialog.children[0];
    assert.equal(inner.classList.contains("adl-dialog-inner"), true);
    assert.deepEqual(
        inner.children.map((child) => child.className),
        ["adl-dialog-title", "adl-dialog-body", "adl-dialog-buttons"]
    );

    const dialogBody = inner.children[1];
    assert.equal(dialogBody.children.length, 3);
    assert.equal(dialogBody.children[0].className, "adl-dialog-icon-message-line");
    assert.equal(dialogBody.children[1].className, "adl adl-dialog-input");
    assert.equal(dialogBody.children[2], custom);

    adl.dismissDialogWindow();
});

test("popup dialogs without body content do not append an empty body wrapper", () => {
    const { body, adl } = createADL();

    adl.showDialog({
        title: "Confirm",
        buttons: [{ text: "OK" }]
    });

    const host = body.children.find((child) => child.classList.contains("adl-overlay-host"));
    const dialog = host.children.find((child) => child.classList.contains("adl-dialog"));
    const inner = dialog.children[0];

    assert.deepEqual(
        inner.children.map((child) => child.className),
        ["adl-dialog-title", "adl-dialog-buttons"]
    );

    adl.dismissDialogWindow();
});

test("flyouts and embedded dialogs keep direct grid layout without dialogPopup", () => {
    const { body, adl } = createADL();

    adl.showDialog({
        title: "Flyout",
        message: "Hello",
        flyout: { position: "right" }
    });

    const host = body.children.find((child) => child.classList.contains("adl-overlay-host"));
    const dialog = host.children.find((child) => child.classList.contains("adl-dialog"));
    assert.equal(dialog.classList.contains("dialogPopup"), false);
    assert.equal(dialog.classList.contains("dialogFlyoutright"), true);

    const flyoutInner = dialog.children[0];
    assert.deepEqual(
        flyoutInner.children.map((child) => child.className),
        ["adl-dialog-title", "adl-dialog-icon-message-line", "adl-dialog-flyout-spacer"]
    );
    assert.equal(flyoutInner.style.gridTemplateRows, "auto auto 1fr");

    adl.dismissDialogWindow();

    const holder = new Element("div");
    adl.showDialog({
        title: "Embedded",
        message: "Inside holder",
        holder
    });

    assert.equal(holder.classList.contains("dialogPopup"), false);
    const holderInner = holder.children[0];
    assert.deepEqual(
        holderInner.children.map((child) => child.className),
        ["adl-dialog-title", "adl-dialog-icon-message-line"]
    );
    assert.equal(holderInner.style.gridTemplateRows, "auto auto");
});

test("flyout CSS constrains custom content and fills phone widths", () => {
    const css = readFileSync(path.join(__dirname, "../adl/adl.css"), "utf8");

    const innerBlock = css.match(/\.dialogFlyoutright \.adl-dialog-inner,\s*\.dialogFlyoutleft \.adl-dialog-inner\s*\{[^}]*\}/);
    assert.ok(innerBlock);
    assert.match(innerBlock[0], /grid-template-columns:\s*minmax\(0,\s*1fr\);/);
    assert.match(innerBlock[0], /height:\s*100%;/);

    const phoneBlock = css.match(/@media \(max-width:\s*650px\)\s*\{[\s\S]*?\.dialogFlyoutleft,\s*\.dialogFlyoutright\s*\{[^}]*\}/);
    assert.ok(phoneBlock);
    assert.match(phoneBlock[0], /width:\s*min\(100vw,\s*420px\);/);
    assert.match(phoneBlock[0], /box-sizing:\s*border-box;/);
});

test("popup dialog CSS constrains height as a flex column and scrolls .adl-dialog-body", () => {
    const css = readFileSync(path.join(__dirname, "../adl/adl.css"), "utf8");

    assert.equal(css.includes(".dialogPopup[open]"), false);

    const popupBlock = css.match(/\.dialogPopup\s*\{[^}]*\}/);
    assert.ok(popupBlock);
    assert.match(popupBlock[0], /display:\s*flex;/);
    assert.match(popupBlock[0], /flex-direction:\s*column;/);
    assert.match(popupBlock[0], /box-sizing:\s*border-box;/);
    assert.match(popupBlock[0], /max-height:/);

    const bodyBlock = css.match(/\.adl-dialog-body\s*\{[^}]*\}/);
    assert.ok(bodyBlock);
    assert.match(bodyBlock[0], /min-height:\s*0;/);
    assert.match(bodyBlock[0], /overflow:\s*auto;/);
});
