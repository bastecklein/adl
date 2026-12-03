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
    return { adl: context.adl };
}

function renderToolbar(items) {
    const { adl } = createADL();
    const host = new Element("div");

    adl.addToolbar({ element: host, items });

    return host.children.find((child) => child.classList.contains("adl-toolbar"));
}

test("toolbar actions without type button are marked interactive for WCO drag regions", () => {
    const toolbar = renderToolbar([
        { icon: "ic_fluent_search_20_regular", title: "Search", func() {} },
        { type: "button", icon: "ic_fluent_add_20_regular", title: "Add", func() {} },
        { type: "button", icon: "ic_fluent_more_20_regular", title: "Static" }
    ]);

    assert.ok(toolbar);

    const untypedAction = toolbar.children[0];
    assert.equal(untypedAction.classList.contains("adl-toolbar-button"), false);
    assert.equal(untypedAction.classList.contains("adl-toolbar-interactive"), true);

    const buttonAction = toolbar.children[1];
    assert.equal(buttonAction.classList.contains("adl-toolbar-interactive"), true);

    const staticButton = toolbar.children[2];
    assert.equal(staticButton.classList.contains("adl-toolbar-button-noaction"), true);
    assert.equal(staticButton.classList.contains("adl-toolbar-interactive"), false);
});

test("custom toolbar elements are marked interactive for WCO drag regions", () => {
    const toolbar = renderToolbar([
        { type: "element", element: new Element("div") }
    ]);
    const holder = toolbar.children[0];

    assert.equal(holder.classList.contains("adl-toolbar-item-element"), true);
    assert.equal(holder.classList.contains("adl-toolbar-interactive"), true);
});

test("WCO drag-region CSS excludes interactive toolbar items", () => {
    const css = readFileSync(path.join(__dirname, "../adl/adl.css"), "utf8");
    const mainToolbarRule = css.match(/\.adl-main-app-toolbar \.adl-toolbar-button,\s*\.adl-main-app-toolbar \.adl-toolbar-interactive\s*\{[^}]*\}/);
    const windowDragRule = css.match(/\.adl-window-drag \.adl-toolbar-button,\s*\.adl-window-drag \.adl-toolbar-interactive\s*\{[^}]*\}/);

    assert.ok(mainToolbarRule);
    assert.match(mainToolbarRule[0], /-webkit-app-region:\s*no-drag;/);

    assert.ok(windowDragRule);
    assert.match(windowDragRule[0], /-webkit-app-region:\s*no-drag;/);
});
