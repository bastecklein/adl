import "./FluentSystemIcons-Resizable.ttf";
import "./adl.css";
import { createClassedElement, distBetweenPoints, rgbToHex, hexToRGB } from "common-helpers";
import icons from "./FluentSystemIcons-Resizable.json";

const GP_HILIGHT_PADDING = 12;
const emojiRegex = /\p{Emoji_Presentation}/u;

const DEFAULT_COLORPICKER_OPTIONS = [
    [ "#ef9a9a","#FFCC80","#FFF59D","#A5D6A7","#90CAF9","#B39DDB","#F48FB1","#BCAAA4","#ffffff" ],
    [ "#f44336","#FF9800","#FFEB3B","#4CAF50","#2196F3","#9C27B0","#E91E63","#795548","#9E9E9E" ],
    [ "#b71c1c","#E65100","#F9A825","#1B5E20","#0D47A1","#4A148C","#880E4F","#3E2723","#000000" ]
];

export const COMMON_FLUENT_ICONS = {
    home: "ic_fluent_home_20_regular",
    privacy: "ic_fluent_incognito_20_regular",
    letter: "ic_fluent_mail_20_regular",
    letter_edit: "ic_fluent_mail_edit_20_regular",
    user: "ic_fluent_person_20_regular",
    question: "ic_fluent_question_circle_20_regular",
    save: "ic_fluent_save_20_regular",
    save_as: "ic_fluent_save_edit_20_regular",
    settings: "ic_fluent_settings_20_regular",
    like: "ic_fluent_thumb_like_20_regular",
    rate: "ic_fluent_thumb_like_dislike_20_regular",
    dislike: "ic_fluent_thumb_dislike_20_regular",
    trophy: "ic_fluent_trophy_20_regular",
    warning: "ic_fluent_warning_20_regular",
    tools: "ic_fluent_wrench_screwdriver_20_regular",
    controller: "ic_fluent_xbox_controller_20_regular",
    apps: "ic_fluent_app_folder_20_regular",
    package: "ic_fluent_box_20_regular",
    camera: "ic_fluent_camera_20_regular",
    cloud: "ic_fluent_cloud_20_regular",
    cloud_download: "ic_fluent_cloud_arrow_down_20_regular",
    cloud_upload: "ic_fluent_cloud_arrow_up_20_regular",
    cloud_sync: "ic_fluent_cloud_sync_20_regular",
    color: "ic_fluent_color_20_regular",
    exit: "ic_fluent_sign_out_20_regular",
    new: "ic_fluent_document_20_regular",
    open: "ic_fluent_folder_20_regular",
    open_folder: "ic_fluent_folder_open_20_regular",
    gift: "ic_fluent_gift_20_regular",
    image: "ic_fluent_image_20_regular",
    info: "ic_fluent_info_20_regular",
    friends: "ic_fluent_people_community_20_regular",
    print: "ic_fluent_print_20_regular",
    award: "ic_fluent_ribbon_20_regular",
    sound_on: "ic_fluent_speaker_2_20_regular",
    sound_off: "ic_fluent_speaker_off_20_regular",
    purchase: "ic_fluent_shopping_bag_20_regular",
    purchase_check: "ic_fluent_shopping_bag_checkmark_20_regular",
    delete: "ic_fluent_delete_20_regular",
    translate: "ic_fluent_translate_auto_20_regular"
};

let adlTheme = "#1565C0";
let forceTheme = null;
let adlDialog = null;
let adlDialogHost = null;
let adlDialogScrim = null;
let adlDialogIsOpen = false;
let adlDialogCanDismiss = false;
let adlDialogSavedFocus = null;
let adlDialogInertStates = [];
let adlDialogSavedBodyOverflow = null;
let currentADLDialog = null;
let currentDialogInput = null;
let currentDialogSlider = null;
let currentDialogProgress = null;
let adlIsInit = false;
let adlDynamicStyle = null;
let toastHolder = null;
let pendingDialogs = [];
let transparentWindow = false;

const ADL_PLATFORMS = ["linux", "windows", "mac", "chromeos", "android", "ios", "web"];

let adlPlatformOverride = null;
let adlWcoOverride = null;
let adlStyleOverride = null;

function getUrlParam(name) {
    try {
        if(!window.location || !window.location.search) {
            return null;
        }

        return new URLSearchParams(window.location.search).get(name);
    } catch {
        return null;
    }
}

(function applyUrlOverrides() {
    const platform = getUrlParam("adl-platform");

    if(platform && platform != "auto" && ADL_PLATFORMS.indexOf(platform) > -1) {
        adlPlatformOverride = platform;
    }

    const wco = getUrlParam("adl-wco");

    if(wco === "1" || wco === "true") {
        adlWcoOverride = true;
    } else if(wco === "0" || wco === "false") {
        adlWcoOverride = false;
    }

    const style = getUrlParam("adl-style");

    if(style && style != "auto") {
        adlStyleOverride = style;
    }
})();

function detectPlatform() {
    let ua = "";

    if(typeof navigator !== "undefined" && navigator.userAgent) {
        ua = navigator.userAgent;
    }

    if(/CrOS/.test(ua)) {
        return "chromeos";
    }

    if(/Android/i.test(ua)) {
        return "android";
    }

    if(/iPhone|iPad|iPod/i.test(ua)) {
        return "ios";
    }

    if(/Windows/i.test(ua)) {
        return "windows";
    }

    if(/Macintosh|Mac OS X/i.test(ua)) {
        return "mac";
    }

    if(/Linux|X11/i.test(ua)) {
        return "linux";
    }

    return "web";
}

function detectWco() {
    return !!(typeof navigator !== "undefined" && navigator.windowControlsOverlay && navigator.windowControlsOverlay.visible);
}

export function getPlatform() {
    return adlPlatformOverride || detectPlatform();
}

export function isWcoActive() {
    if(adlWcoOverride !== null) {
        return adlWcoOverride;
    }

    return detectWco();
}

export function getAdlStyle() {
    if(adlStyleOverride) {
        return adlStyleOverride;
    }

    return getPlatform() === "linux" ? "linux" : "default";
}

function useLinuxStyle() {
    return getAdlStyle() === "linux";
}

function updatePlatformClasses() {
    if(typeof document === "undefined" || !document.documentElement) {
        return;
    }

    const root = document.documentElement;
    const body = document.body;
    const platform = getPlatform();
    const simulatedWco = adlWcoOverride === true && !detectWco();
    const linuxStyle = useLinuxStyle();
    const targets = body ? [root, body] : [root];
    const platforms = ["linux", "windows", "mac", "chromeos", "android", "ios", "web"];

    for(let i = 0; i < targets.length; i++) {
        const target = targets[i];

        target.classList.toggle("adl-linux", linuxStyle);

        for(let p = 0; p < platforms.length; p++) {
            const name = platforms[p];

            target.classList.toggle("adl-platform-" + name, platform == name);

            if(name != "linux") {
                target.classList.toggle("adl-" + name, platform == name);
            }
        }
    }

    root.classList.toggle("adl-wco", isWcoActive());
    root.classList.toggle("adl-wco-simulated", simulatedWco);
    root.classList.toggle("adl-transparent-window", transparentWindow && !linuxStyle);
    root.setAttribute("data-adl-platform", platform);

    if(body) {
        body.setAttribute("data-adl-platform", platform);
    }
}

export function setPlatformOverride(options) {
    if(options) {
        if("platform" in options) {
            adlPlatformOverride = (options.platform && options.platform != "auto") ? options.platform : null;
        }

        if("wco" in options) {
            adlWcoOverride = (options.wco === null || typeof options.wco === "undefined") ? null : !!options.wco;
        }

        if("style" in options) {
            adlStyleOverride = (options.style && options.style != "auto") ? options.style : null;
        }
    } else {
        adlPlatformOverride = null;
        adlWcoOverride = null;
        adlStyleOverride = null;
    }

    if(adlIsInit) {
        setupDynamicStyles();
        updateAppShells();
    }
}

if(window.wacUtils2) {
    window.wacUtils2.ipcInvoke("supportsTransparency", null).then(function(supports) {
        if(supports) {
            transparentWindow = true;

            if(adlIsInit) {
                setupDynamicStyles();
            }
        }
    });
}

if(window.Android && window.Android.supportsTransparency) {
    transparentWindow = window.Android.supportsTransparency();
}

window.addEventListener("focus", function() {
    setTheme(adlTheme, forceTheme);
});

if(window.chrome && window.chrome.webview && window.chrome.webview.postMessage) {
    window.chrome.webview.addEventListener("message", function(e){
        if(e && e.data && e.data.type) {
            const data = e.data;
            const type = data.type;

            if(type == "getSupportsMicaResponse") {
                if(data && data.data && data.data == "1") {
                    transparentWindow = true;
                    setTheme(adlTheme, forceTheme);
                }
            }
        }
    });

    window.chrome.webview.postMessage({
        type: "getSupportsMica",
        data: ""
    });
}

/**
 * @deprecated
 */
function addIonicons() {
    console.warn("ADL Ion Icon support depreciated");
}

export function setTheme(color = "#1565C0", forceThemeLightOrDark = null) {

    if(!adlIsInit) {
        initADL();
    }

    adlTheme = color;
    forceTheme = forceThemeLightOrDark;

    setupDynamicStyles();

    if(getOverallThemeLight()) {
        document.body.classList.remove("adlDark");
    } else {
        document.body.classList.add("adlDark");
    }

    if(window.wacUtils2) {
        window.wacUtils2.ipcSend("forceAppTheme", forceTheme);
    }
}

function setupDynamicStyles() {

    if(!adlDynamicStyle) {
        adlDynamicStyle = document.createElement("style");
        document.getElementsByTagName("head")[0].appendChild(adlDynamicStyle);
    }
    
    let styleFG = "#000000";

    if(isHexColorDark(adlTheme)) {
        styleFG = "#FFFFFF";
    }

    const lightTheme = getOverallThemeLight();
    const linuxStyle = useLinuxStyle();

    let tintFG = "#000000";

    const rgb = hexToRGB(adlTheme);

    const tintColor = {
        r: 0,
        g: 0,
        b: 0
    };

    const tintColorAlt = {
        r: 0,
        g: 0,
        b: 0
    };

    if(lightTheme) {
        const blendAmt = 0.96;

        tintColor.r = normalizeBlend(rgb.r, blendAmt);
        tintColor.g = normalizeBlend(rgb.g, blendAmt);
        tintColor.b = normalizeBlend(rgb.b, blendAmt);

        const blendAmtAlt = 0.86;

        tintColorAlt.r = normalizeBlend(rgb.r, blendAmtAlt);
        tintColorAlt.g = normalizeBlend(rgb.g, blendAmtAlt);
        tintColorAlt.b = normalizeBlend(rgb.b, blendAmtAlt);
    } else {
        tintColor.r = normalizeOffset(weighColors(rgb.r, 19, 0.05, 0.8), 10);
        tintColor.g = normalizeOffset(weighColors(rgb.g, 20, 0.05, 0.8), 10);
        tintColor.b = normalizeOffset(weighColors(rgb.b, 21, 0.05, 0.8), 10);

        tintColorAlt.r = normalizeOffset(weighColors(rgb.r, 19, 0.1, 0.7), 15);
        tintColorAlt.g = normalizeOffset(weighColors(rgb.g, 20, 0.1, 0.7), 15);
        tintColorAlt.b = normalizeOffset(weighColors(rgb.b, 21, 0.1, 0.7), 15);

        tintFG = "#ffffff";
    }

    let tintHex = rgbToHex(tintColor.r, tintColor.g, tintColor.b);
    let altHex = rgbToHex(tintColorAlt.r, tintColorAlt.g, tintColorAlt.b);

    let linuxHeaderbarBg = null;

    if(linuxStyle) {
        linuxHeaderbarBg = lightTheme ? "#ffffff" : "#2e2e32";
        tintHex = lightTheme ? "#fafafb" : "#222226";
        altHex = tintHex;
        tintFG = lightTheme ? "rgba(0, 0, 6, 0.8)" : "#ffffff";
    }

    const metaThemeColor = document.querySelector("meta[name=theme-color]");
    
    const backdrop = usingBackdrop();

    if(backdrop && metaThemeColor) {
        if(linuxStyle) {
            const groupedShell = document.querySelector(".adl-app-shell.adl-app-surface-grouped");
            metaThemeColor.setAttribute("content", groupedShell ? tintHex : linuxHeaderbarBg);
        } else if(window.matchMedia('(display-mode: tabbed)').matches) {
            const offset = -25;
            const nRGB = hexToOffset(tintHex, offset);
            const hex = rgbToHex(nRGB.r, nRGB.g, nRGB.b);
            metaThemeColor.setAttribute("content", hex);
        } else {
            metaThemeColor.setAttribute("content", tintHex);
        }
    }

    let dynStyle = "* { accent-color: " + adlTheme + "; } ";

    dynStyle += ":root { --adl-theme-color: " + adlTheme + "; --adl-theme-color-fg: " + styleFG + "; --adl-tint-color: " + tintHex + "; --adl-tint-color-alt: " + altHex + "; --adl-tint-color-fg: " + tintFG + "; } ";

    if(linuxStyle) {
        const windowBg = lightTheme ? "#fafafb" : "#222226";
        const headerbarBg = linuxHeaderbarBg;
        const sidebarBg = lightTheme ? "#ebebed" : "#2e2e32";
        const viewBg = lightTheme ? "#ffffff" : "#1d1d20";
        const popoverBg = lightTheme ? "#ffffff" : "#36363a";
        const borderColor = lightTheme ? "rgba(0, 0, 6, 0.12)" : "rgba(255, 255, 255, 0.12)";
        const hoverColor = lightTheme ? "rgba(0, 0, 6, 0.08)" : "rgba(255, 255, 255, 0.1)";

        dynStyle += ":root { --adl-window-bg: " + windowBg + "; --adl-headerbar-bg: " + headerbarBg + "; --adl-sidebar-bg: " + sidebarBg + "; --adl-view-bg: " + viewBg + "; --adl-popover-bg: " + popoverBg + "; --adl-border-color: " + borderColor + "; --adl-hover-color: " + hoverColor + "; --adl-headerbar-border: " + borderColor + "; } ";
    }

    if(backdrop && metaThemeColor) {
        if(window.matchMedia('(display-mode: tabbed)').matches) {
            dynStyle += " body { background-color: " + tintHex + "; } ";
        }
    }

    if(backdrop) {
        dynStyle += " body { height: 100%; width: 100%; margin: 0px; padding: 0px; overflow: hidden; } ";
    }

    if(transparentWindow && !linuxStyle) {
        dynStyle += " html, body { background-color: transparent !important; background: transparent !important; } ";
        dynStyle += " .adl-backdrop, .adl-tint { background-color: transparent !important; color: " + tintFG + "; background: transparent !important; } ";
    }

    dynStyle += " .adl-codeblock { background-color: " + adlTheme + "; color: " + styleFG + "; } ";

    adlDynamicStyle.innerHTML = dynStyle;

    updatePlatformClasses();
}

function usingBackdrop() {
    if(document.querySelector(".adl-backdrop")) {
        return true;
    }

    if(document.querySelector(".adl-tint")) {
        return true;
    }

    return false;
}

export function addToolbar(options) {
    if(!adlIsInit) {
        initADL();
    }

    if(!options || !options.element) {
        return;
    }

    options.element.innerHTML = "";

    const toolbar = createClassedElement("div", "adl-toolbar");

    let gridCols = "";
    const items = options.items || [];

    for(let i = 0; i < items.length; i++) {
        const item = items[i];

        const ele = createToolbarElement(item);

        if(ele) {
            toolbar.appendChild(ele);

            if(item.type == "spacer" || item.type == "title" || item.fill) {
                gridCols += " 1fr";
            } else {
                gridCols += " auto";
            }
        }
    }

    toolbar.style.gridTemplateColumns = gridCols.trim();

    if(options.background) {
        setElementBgFg(toolbar, options.background);
    }

    if(options.foreground) {
        toolbar.style.color = options.foreground;
    }

    options.element.appendChild(toolbar);
}

function createToolbarElement(item) {
    if(!item) {
        return null;
    }

    if(item.type == "seperator" || item.type == "separator") {
        return createClassedElement("div", "adl-toolbar-seperator");
    }

    if(item.type == "element") {
        if(!item.element) {
            return null;
        }

        const holder = createClassedElement("div", "adl-toolbar-item adl-toolbar-item-element");

        if(item.center) {
            holder.classList.add("adl-toolbar-item-center");
        } else {
            holder.classList.add("adl-toolbar-interactive");
        }

        holder.appendChild(item.element);

        return holder;
    }

    const element = createClassedElement("div", "adl-toolbar-item");

    if(item.center) {
        element.classList.add("adl-toolbar-item-center");
    }

    const interactive = !!(item.func || item.menu || item.customPopup);

    if(item.type == "button" || interactive) {
        element.classList.add("adl-toolbar-button");

        if(!interactive) {
            element.classList.add("adl-toolbar-button-noaction");
        }
    }

    if(interactive) {
        element.classList.add("adl-toolbar-interactive");
    }

    if("selected" in item) {
        element.classList.toggle("adl-toolbar-button-selected", !!item.selected);
        element.setAttribute("aria-pressed", item.selected ? "true" : "false");
    }

    if(item.title) {
        element.title = item.title;
    }

    if(item.func || item.menu || item.customPopup) {
        element.onclick = function(e) {
            const elemRect = this.getBoundingClientRect();

            const retData = {
                x: e.clientX,
                y: elemRect.bottom + 4,
                toolbarRect: elemRect
            };

            if(item.tag) {
                retData.tag = item.tag;
            }

            if(item.func) {
                item.func(retData);
            }

            if(item.menu) {
                spawnMenu(item.menu, retData.x, retData.y);
            }

            if(item.customPopup) {
                spawnCustomPopup(item.customPopup, retData.x, retData.y);
            }
        };
    }

    if(item.icon) {
        const icon = createClassedElement("div", "adl-toolbar-icon");
        const glyph = getItemIcon(item.icon, item.iconColor);

        if(item.iconWeight) {
            glyph.style.fontWeight = item.iconWeight;
        }

        icon.appendChild(glyph);
        element.appendChild(icon);
    }

    if(item.label) {
        const label = createClassedElement("div", "adl-toolbar-label", item.label);

        if(item.type == "title") {

            label.classList.add("adl-toolbar-title");

            if(item.centered) {
                label.classList.add("adl-toolbar-title-centered");
            }

        }

        element.appendChild(label);
    }

    if(item.icon && item.label) {
        element.classList.add("adl-toolbar-item-icon-and-label");

    }

    return element;
}

function setSidebarCaretIcon(caret, open) {
    if(!caret) {
        return;
    }

    caret.innerHTML = "";
    caret.appendChild(getItemIcon(open ? "ic_fluent_caret_down_20_regular" : "ic_fluent_caret_right_20_regular"));
    caret.title = open ? "Collapse" : "Expand";
    caret.setAttribute("aria-label", caret.title);
}

export function addSidebar(options) {
    if(!options || !options.element) {
        return null;
    }

    if(!adlIsInit) {
        initADL();
    }

    const sidebar = {
        element: options.element,
        items: options.items || [],
        selectedId: options.selectedId || null,
        openState: {},
        itemNodes: {},
        onSelect: options.onSelect || null,
        onToggle: options.onToggle || null
    };

    function getContextMenu(item, event) {
        let menu = item.contextMenu;

        if(typeof menu === "function") {
            menu = menu(item, event);
        }

        if(!menu) {
            return null;
        }

        if(Array.isArray(menu)) {
            return {
                items: menu
            };
        }

        return menu;
    }

    function selectItem(id) {
        sidebar.selectedId = id;

        for(const key in sidebar.itemNodes) {
            const node = sidebar.itemNodes[key];
            const selected = key === id;

            node.row.classList.toggle("adl-sidebar-item-selected", selected);
            node.row.setAttribute("aria-selected", selected ? "true" : "false");
        }
    }

    function toggleGroup(id) {
        const node = sidebar.itemNodes[id];

        if(!node || !node.hasChildren) {
            return;
        }

        const open = !sidebar.openState[id];

        sidebar.openState[id] = open;

        node.group.classList.toggle("adl-sidebar-group-closed", !open);
        node.row.setAttribute("aria-expanded", open ? "true" : "false");
        setSidebarCaretIcon(node.caret, open);

        if(node.item.onToggle) {
            node.item.onToggle(open, node.item);
        }

        if(sidebar.onToggle) {
            sidebar.onToggle(node.item, open);
        }
    }

    function renderItems(items, container, path) {
        for(let i = 0; i < items.length; i++) {
            const item = items[i];

            if(!item) {
                continue;
            }

            if(item.type == "header") {
                const header = createClassedElement("div", "adl-sidebar-header");

                header.textContent = item.label || "";
                container.appendChild(header);
                continue;
            }

            if(item.type == "separator" || item.type == "seperator") {
                container.appendChild(createClassedElement("div", "adl-sidebar-separator"));
                continue;
            }

            const id = item.id ? String(item.id) : path + "-" + i;
            const hasChildren = !!(item.children && item.children.length > 0);
            const group = createClassedElement("div", "adl-sidebar-group");
            const row = createClassedElement("div", "adl-sidebar-item");

            row.dataset.itemId = id;

            if(hasChildren) {
                row.classList.add("adl-sidebar-item-expandable");
            }

            row.tabIndex = item.disabled ? -1 : 0;
            row.setAttribute("role", "button");
            row.setAttribute("aria-selected", "false");

            if(item.title || item.label) {
                row.title = item.title || item.label;
            }

            if(item.className) {
                const extraClasses = String(item.className).split(/\s+/);

                for(let c = 0; c < extraClasses.length; c++) {
                    if(extraClasses[c]) {
                        row.classList.add(extraClasses[c]);
                    }
                }
            }

            if(item.disabled) {
                row.classList.add("adl-sidebar-item-disabled");
            }

            let open = false;

            if(hasChildren) {
                if(typeof item.open === "boolean") {
                    open = item.open;
                    sidebar.openState[id] = open;
                } else if(typeof sidebar.openState[id] === "boolean") {
                    open = sidebar.openState[id];
                } else {
                    open = false;
                    sidebar.openState[id] = false;
                }

                group.classList.toggle("adl-sidebar-group-closed", !open);
                row.setAttribute("aria-expanded", open ? "true" : "false");
            }

            const selected = sidebar.selectedId ? (id === sidebar.selectedId) : (item.selected === true);

            if(selected) {
                row.classList.add("adl-sidebar-item-selected");
                row.setAttribute("aria-selected", "true");
            }

            let caret = null;

            if(hasChildren) {
                caret = createClassedElement("button", "adl-sidebar-caret");
                caret.type = "button";

                setSidebarCaretIcon(caret, open);

                caret.onclick = function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    toggleGroup(id);
                };

                row.appendChild(caret);
            }

            if(item.color) {
                const dot = createClassedElement("div", "adl-sidebar-item-color");

                dot.style.backgroundColor = item.color;
                row.appendChild(dot);
            }

            if(item.icon) {
                const iconHolder = createClassedElement("div", "adl-sidebar-item-icon");

                iconHolder.appendChild(getItemIcon(item.icon, item.iconColor));
                row.appendChild(iconHolder);
            }

            const content = createClassedElement("div", "adl-sidebar-item-content");
            const title = createClassedElement("div", "adl-sidebar-item-title");

            title.textContent = item.label || "";
            content.appendChild(title);

            if(item.subtitle) {
                const subtitle = createClassedElement("div", "adl-sidebar-item-subtitle");

                subtitle.textContent = item.subtitle;
                content.appendChild(subtitle);
            }

            row.appendChild(content);

            if(item.actions && item.actions.length > 0) {
                const actions = createClassedElement("div", "adl-sidebar-item-actions");

                for(let a = 0; a < item.actions.length; a++) {
                    const action = item.actions[a];

                    if(!action || action.hidden) {
                        continue;
                    }

                    const button = createClassedElement("button", "adl-sidebar-item-action");

                    button.type = "button";

                    if(action.title) {
                        button.title = action.title;
                        button.setAttribute("aria-label", action.title);
                    }

                    if(action.icon) {
                        button.appendChild(getItemIcon(action.icon, action.color));
                    }

                    button.onclick = function(e) {
                        e.preventDefault();
                        e.stopPropagation();

                        if(action.func) {
                            action.func(e);
                        }
                    };

                    actions.appendChild(button);
                }

                if(actions.children.length > 0) {
                    row.appendChild(actions);
                }
            }

            row.onclick = function(e) {
                if(item.disabled) {
                    return;
                }

                if(item.func) {
                    selectItem(id);
                    item.func(e);

                    if(sidebar.onSelect) {
                        sidebar.onSelect(item, e);
                    }
                } else if(hasChildren) {
                    toggleGroup(id);
                } else {
                    selectItem(id);

                    if(sidebar.onSelect) {
                        sidebar.onSelect(item, e);
                    }
                }
            };

            row.onkeydown = function(e) {
                if(e.target != row) {
                    return;
                }

                if(e.key == "Enter" || e.key == " ") {
                    e.preventDefault();
                    row.click();
                    return;
                }

                if(hasChildren && e.key == "ArrowRight" && !sidebar.openState[id]) {
                    e.preventDefault();
                    toggleGroup(id);
                }

                if(hasChildren && e.key == "ArrowLeft" && sidebar.openState[id]) {
                    e.preventDefault();
                    toggleGroup(id);
                }
            };

            if(item.contextMenu) {
                row.oncontextmenu = function(e) {
                    e.preventDefault();
                    e.stopPropagation();

                    const menu = getContextMenu(item, e);

                    if(!menu || !menu.items || menu.items.length == 0) {
                        return;
                    }

                    let x = e.clientX;
                    let y = e.clientY;

                    if(!x || !y) {
                        const rect = row.getBoundingClientRect();

                        x = rect.left;
                        y = rect.bottom;
                    }

                    spawnMenu(menu, x, y);
                };
            }

            group.appendChild(row);

            if(hasChildren) {
                const childHolder = createClassedElement("div", "adl-sidebar-children");

                group.appendChild(childHolder);
                renderItems(item.children, childHolder, id);
            }

            container.appendChild(group);
            sidebar.itemNodes[id] = {
                id: id,
                group: group,
                row: row,
                caret: caret,
                item: item,
                hasChildren: hasChildren
            };
        }
    }

    function render() {
        sidebar.itemNodes = {};
        sidebar.element.innerHTML = "";
        sidebar.element.classList.add("adl-sidebar-items");

        renderItems(sidebar.items, sidebar.element, "adl-sidebar");
    }

    sidebar.setItems = function(items) {
        sidebar.items = items || [];
        render();
    };

    sidebar.setSelected = function(id) {
        selectItem(id || null);
    };

    sidebar.expand = function(id) {
        const node = sidebar.itemNodes[id];

        if(node && node.hasChildren && !sidebar.openState[id]) {
            toggleGroup(id);
        }
    };

    sidebar.collapse = function(id) {
        const node = sidebar.itemNodes[id];

        if(node && node.hasChildren && sidebar.openState[id]) {
            toggleGroup(id);
        }
    };

    sidebar.getOpenIds = function() {
        const ids = [];

        for(const id in sidebar.openState) {
            if(sidebar.openState[id]) {
                ids.push(id);
            }
        }

        return ids;
    };

    sidebar.destroy = function() {
        sidebar.element.innerHTML = "";
        sidebar.element.classList.remove("adl-sidebar-items");
        sidebar.itemNodes = {};
    };

    render();

    return sidebar;
}

export function addTabs(options) {
    if(!options || !options.element) {
        return null;
    }

    if(!adlIsInit) {
        initADL();
    }

    const tabs = {
        element: options.element,
        items: options.items || [],
        activeId: (options.activeId != null) ? String(options.activeId) : null,
        showNewTab: options.showNewTab !== false,
        onSelect: options.onSelect || null,
        onClose: options.onClose || null,
        onNewTab: options.onNewTab || null
    };

    let wheelListener = null;

    function getTabId(item, index) {
        if(item && item.id != null) {
            return String(item.id);
        }

        return "adl-tab-" + index;
    }

    function findItem(id) {
        for(let i = 0; i < tabs.items.length; i++) {
            if(getTabId(tabs.items[i], i) == id) {
                return tabs.items[i];
            }
        }

        return null;
    }

    function findTabElement(id) {
        const elements = tabs.element.querySelectorAll(".adl-tab");

        for(let i = 0; i < elements.length; i++) {
            if(elements[i].dataset.tabId == id) {
                return elements[i];
            }
        }

        return null;
    }

    function scrollTo(id) {
        const element = findTabElement(id);

        if(!element) {
            return;
        }

        if(element.scrollIntoView) {
            element.scrollIntoView({
                block: "nearest",
                inline: "nearest"
            });
        }

        const container = tabs.element;
        const style = getComputedStyle(container);
        const padLeft = parseFloat(style.paddingLeft) || 0;
        const padRight = parseFloat(style.paddingRight) || 0;
        const containerRect = container.getBoundingClientRect();
        const elementRect = element.getBoundingClientRect();

        if(elementRect.left < containerRect.left + padLeft) {
            container.scrollLeft -= (containerRect.left + padLeft) - elementRect.left;
        } else if(elementRect.right > containerRect.right - padRight) {
            container.scrollLeft += elementRect.right - (containerRect.right - padRight);
        }
    }

    function updateActiveState() {
        const elements = tabs.element.querySelectorAll(".adl-tab");

        for(let i = 0; i < elements.length; i++) {
            const element = elements[i];
            const active = element.dataset.tabId == tabs.activeId;
            const close = element.querySelector(".adl-tab-close");

            element.classList.toggle("adl-tab-active", active);
            element.setAttribute("aria-selected", active ? "true" : "false");
            element.tabIndex = active ? 0 : -1;

            if(close) {
                close.tabIndex = active ? 0 : -1;
            }
        }
    }

    function activate(id, item, event, focus) {
        if(!tabs.items.length || id == tabs.activeId) {
            if(focus) {
                const current = findTabElement(id);

                if(current) {
                    current.focus();
                }
            }

            return;
        }

        const previousId = tabs.activeId;

        tabs.activeId = id;
        updateActiveState();
        scrollTo(id);

        if(focus) {
            const current = findTabElement(id);

            if(current) {
                current.focus();
            }
        }

        if(tabs.onSelect) {
            const result = tabs.onSelect(id, item, event);

            if(result === false) {
                tabs.activeId = previousId;
                updateActiveState();
                scrollTo(previousId);
            }
        }
    }

    function closeTab(id, item, event) {
        if(tabs.onClose) {
            tabs.onClose(id, item, event);
        }
    }

    function render() {
        tabs.element.innerHTML = "";
        tabs.element.classList.add("adl-tabs");
        tabs.element.setAttribute("role", "tablist");

        let activeId = tabs.activeId;
        let activeItem = activeId ? findItem(activeId) : null;

        if(!activeItem && tabs.items.length > 0) {
            for(let i = 0; i < tabs.items.length; i++) {
                if(tabs.items[i] && tabs.items[i].active) {
                    activeItem = tabs.items[i];
                    activeId = getTabId(activeItem, i);
                    break;
                }
            }
        }

        if(!activeItem && tabs.items.length > 0) {
            activeItem = tabs.items[0];
            activeId = getTabId(activeItem, 0);
        }

        tabs.activeId = activeItem ? activeId : null;

        for(let i = 0; i < tabs.items.length; i++) {
            const item = tabs.items[i];

            if(!item) {
                continue;
            }

            const id = getTabId(item, i);
            const active = id == tabs.activeId;
            const tab = createClassedElement("div", "adl-tab");

            tab.dataset.tabId = id;
            tab.setAttribute("role", "tab");
            tab.setAttribute("aria-selected", active ? "true" : "false");
            tab.tabIndex = active ? 0 : -1;

            if(item.className) {
                const classes = String(item.className).split(/\s+/);

                for(let c = 0; c < classes.length; c++) {
                    if(classes[c]) {
                        tab.classList.add(classes[c]);
                    }
                }
            }

            if(item.title || item.label) {
                tab.title = (item.title || item.label) + ((item.dirty || item.unsaved) ? " (unsaved)" : "");
            }

            if(item.icon) {
                const iconHolder = createClassedElement("div", "adl-tab-icon");

                iconHolder.appendChild(getItemIcon(item.icon, item.iconColor));
                tab.appendChild(iconHolder);
            }

            const label = createClassedElement("div", "adl-tab-label");

            label.textContent = item.label || "";
            tab.appendChild(label);

            if(item.dirty || item.unsaved) {
                tab.appendChild(createClassedElement("div", "adl-tab-dirty"));
            }

            if(item.closable !== false) {
                const close = createClassedElement("button", "adl-tab-close");

                close.type = "button";
                close.tabIndex = active ? 0 : -1;
                close.title = "Close " + (item.label || "tab");
                close.setAttribute("aria-label", close.title);
                close.appendChild(getItemIcon("ic_fluent_dismiss_20_regular"));

                close.onclick = function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    closeTab(id, item, e);
                };

                tab.appendChild(close);
            }

            tab.onclick = function(e) {
                activate(id, item, e, false);
            };

            tab.onauxclick = function(e) {
                if(e.button == 1 && item.closable !== false) {
                    e.preventDefault();
                    closeTab(id, item, e);
                }
            };

            tab.onkeydown = function(e) {
                if(e.target != tab) {
                    return;
                }

                if(e.key == "Enter" || e.key == " ") {
                    e.preventDefault();
                    activate(id, item, e, true);
                    return;
                }

                if(e.key == "ArrowLeft" || e.key == "ArrowRight" || e.key == "Home" || e.key == "End") {
                    e.preventDefault();

                    let nextIndex;

                    if(e.key == "ArrowLeft") {
                        nextIndex = i > 0 ? i - 1 : tabs.items.length - 1;
                    } else if(e.key == "ArrowRight") {
                        nextIndex = i < tabs.items.length - 1 ? i + 1 : 0;
                    } else if(e.key == "Home") {
                        nextIndex = 0;
                    } else {
                        nextIndex = tabs.items.length - 1;
                    }

                    const nextItem = tabs.items[nextIndex];
                    const nextId = getTabId(nextItem, nextIndex);

                    activate(nextId, nextItem, e, true);
                }
            };

            tabs.element.appendChild(tab);
        }

        if(tabs.showNewTab) {
            const newTab = createClassedElement("button", "adl-tab-new");

            newTab.type = "button";
            newTab.title = "New tab";
            newTab.setAttribute("aria-label", "New tab");
            newTab.appendChild(getItemIcon("ic_fluent_add_20_regular"));

            newTab.onclick = function(e) {
                e.preventDefault();
                e.stopPropagation();

                if(tabs.onNewTab) {
                    tabs.onNewTab(e);
                }
            };

            tabs.element.appendChild(newTab);
        }

        updateActiveState();

        if(tabs.activeId) {
            scrollTo(tabs.activeId);
        }
    }

    tabs.setItems = function(items) {
        tabs.items = items || [];

        if(tabs.activeId && !findItem(tabs.activeId)) {
            tabs.activeId = null;
        }

        render();
    };

    tabs.setActive = function(id) {
        if(id != null && !findItem(String(id))) {
            return;
        }

        tabs.activeId = id != null ? String(id) : null;
        updateActiveState();

        if(tabs.activeId) {
            scrollTo(tabs.activeId);
        }
    };

    tabs.getActiveId = function() {
        return tabs.activeId;
    };

    tabs.getActiveItem = function() {
        return tabs.activeId ? findItem(tabs.activeId) : null;
    };

    tabs.scrollTo = function(id) {
        scrollTo(String(id));
    };

    tabs.setShowNewTab = function(show) {
        tabs.showNewTab = show !== false;
        render();
    };

    tabs.destroy = function() {
        if(wheelListener) {
            tabs.element.removeEventListener("wheel", wheelListener);
        }

        tabs.element.innerHTML = "";
        tabs.element.classList.remove("adl-tabs");
        tabs.element.removeAttribute("role");
    };

    tabs.element.classList.add("adl-tabs");
    tabs.element.setAttribute("role", "tablist");

    wheelListener = function(e) {
        if(tabs.element.scrollWidth <= tabs.element.clientWidth) {
            return;
        }

        if(Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
            tabs.element.scrollLeft += e.deltaY;
            e.preventDefault();
        }
    };

    tabs.element.addEventListener("wheel", wheelListener, {
        passive: false
    });

    render();

    return tabs;
}

const adlAppShells = [];

function splitShellItems(items) {
    const leading = [];
    const trailing = [];
    let divider = null;

    if(!items) {
        items = [];
    }

    for(let i = 0; i < items.length; i++) {
        const item = items[i];

        if(!divider && item && (item.type == "spacer" || item.type == "title")) {
            divider = item;
        } else if(divider) {
            trailing.push(item);
        } else {
            leading.push(item);
        }
    }

    return {
        leading: leading,
        divider: divider,
        trailing: trailing
    };
}

function buildAutoTitlebarItems(shell) {
    const items = [];

    if(shell.icon) {
        items.push({
            type: "button",
            icon: shell.icon
        });
    }

    if(shell.title) {
        items.push({
            type: "title",
            label: shell.title
        });
    }

    return items;
}

function applyPlatformTitlebarItems(items) {
    if(getPlatform() != "mac") {
        return items;
    }

    const split = splitShellItems(items);
    const result = [];

    if(split.divider) {
        if(split.divider.type == "title") {
            result.push(Object.assign({}, split.divider, {
                centered: false
            }));
        } else {
            result.push(split.divider);
        }
    }

    for(let i = 0; i < split.trailing.length; i++) {
        result.push(split.trailing[i]);
    }

    return result;
}

function insertShellCenterItem(items, centerElement) {
    const split = splitShellItems(items);
    const result = [];

    for(let i = 0; i < split.leading.length; i++) {
        result.push(split.leading[i]);
    }

    result.push({
        type: "element",
        element: centerElement,
        fill: true,
        center: true
    });

    for(let i = 0; i < split.trailing.length; i++) {
        result.push(split.trailing[i]);
    }

    return result;
}

function mergeShellChromeItems(toolbarItems, titlebarItems, centerElement) {
    const toolbar = splitShellItems(toolbarItems);
    const titlebar = splitShellItems(titlebarItems);
    const result = [];

    for(let i = 0; i < toolbar.leading.length; i++) {
        result.push(toolbar.leading[i]);
    }

    let centerItem = null;

    if(centerElement) {
        centerItem = {
            type: "element",
            element: centerElement,
            fill: true,
            center: true
        };
    } else if(titlebar.divider && titlebar.divider.type == "title") {
        centerItem = Object.assign({}, titlebar.divider, {
            centered: false,
            center: true
        });
    } else if(toolbar.divider) {
        centerItem = toolbar.divider;
    } else if(titlebar.trailing.length > 0) {
        centerItem = {
            type: "spacer"
        };
    }

    if(centerItem) {
        result.push(centerItem);
    }

    for(let i = 0; i < titlebar.trailing.length; i++) {
        result.push(titlebar.trailing[i]);
    }

    for(let i = 0; i < toolbar.trailing.length; i++) {
        result.push(toolbar.trailing[i]);
    }

    return result;
}

function mergeShellChromeItemsLeftTitle(toolbarItems, titlebarItems) {
    const toolbar = splitShellItems(toolbarItems);
    const titlebar = splitShellItems(titlebarItems);
    const result = [];

    for(let i = 0; i < toolbar.leading.length; i++) {
        result.push(toolbar.leading[i]);
    }

    if(titlebar.divider && titlebar.divider.type == "title") {
        result.push(Object.assign({}, titlebar.divider, {
            centered: false
        }));
    }

    if(toolbar.divider) {
        result.push(toolbar.divider);
    } else if(toolbar.trailing.length > 0 || titlebar.trailing.length > 0) {
        result.push({
            type: "spacer"
        });
    }

    for(let i = 0; i < titlebar.trailing.length; i++) {
        result.push(titlebar.trailing[i]);
    }

    for(let i = 0; i < toolbar.trailing.length; i++) {
        result.push(toolbar.trailing[i]);
    }

    return result;
}

function buildSidebarHeaderItems(header) {
    const items = [];

    if(header.leading) {
        for(let i = 0; i < header.leading.length; i++) {
            items.push(header.leading[i]);
        }
    }

    if(header.title) {
        items.push({
            type: "title",
            label: header.title,
            center: true
        });
    }

    if(header.trailing) {
        for(let i = 0; i < header.trailing.length; i++) {
            items.push(header.trailing[i]);
        }
    }

    if(header.items) {
        for(let i = 0; i < header.items.length; i++) {
            items.push(header.items[i]);
        }
    }

    if(header.element) {
        items.push({
            type: "element",
            element: header.element,
            fill: true
        });
    }

    return items;
}

function buildSidebarFallbackItems(header) {
    if(!header || header.fallback == "none" || header.fallback === false) {
        return [];
    }

    const items = [];
    const groups = [header.leading, header.trailing, header.items];

    for(let g = 0; g < groups.length; g++) {
        const group = groups[g];

        if(!group) {
            continue;
        }

        for(let i = 0; i < group.length; i++) {
            const item = group[i];

            if(!item || item.type == "title" || item.type == "spacer" || item.fill) {
                continue;
            }

            if((item.type == "separator" || item.type == "seperator") && items.length == 0) {
                continue;
            }

            items.push(item);
        }
    }

    if(header.element) {
        items.push({
            type: "element",
            element: header.element
        });
    }

    return items;
}

function buildSidebarToggleItem(shell) {
    if(isOverlaySidebar(shell)) {
        const open = !!shell.sidebarOverlayOpen;

        return {
            type: "button",
            icon: open ? "ic_fluent_dismiss_20_regular" : "ic_fluent_navigation_20_regular",
            title: open ? "Close navigation" : "Open navigation",
            pin: true,
            func: function() {
                shell.setSidebarOverlayOpen(!open);
            }
        };
    }

    const collapsed = !shell.sidebarVisible;
    const compact = collapsed && getShellSidebarCollapseMode(shell) == "compact";

    return {
        type: "button",
        icon: collapsed ? "ic_fluent_panel_left_expand_20_regular" : "ic_fluent_panel_left_contract_20_regular",
        title: collapsed ? (compact ? "Expand sidebar" : "Show sidebar") : "Hide sidebar",
        pin: true,
        func: function() {
            shell.setSidebarVisible(collapsed);
        }
    };
}

function getSidebarNarrowStyle(shell) {
    const style = (shell.sidebar && shell.sidebar.narrowStyle) || "overlay";

    return style == "page" ? "page" : "overlay";
}

function isNarrowSidebar(shell) {
    if(!shell.sidebar) {
        return false;
    }

    const breakpoint = shell.sidebarOverlayBreakpoint || 0;

    if(breakpoint <= 0) {
        return false;
    }

    return window.innerWidth < breakpoint;
}

function isOverlaySidebar(shell) {
    return isNarrowSidebar(shell) && getSidebarNarrowStyle(shell) != "page";
}

function isPageSidebar(shell) {
    return isNarrowSidebar(shell) && getSidebarNarrowStyle(shell) == "page";
}

function buildSidebarBackItem(shell) {
    return {
        type: "button",
        icon: "ic_fluent_chevron_left_20_regular",
        title: "Back",
        pin: true,
        func: function() {
            const handler = shell.backHandler || (shell.sidebar && shell.sidebar.onBack);

            if(typeof handler == "function") {
                handler();
            } else {
                shell.showSidebarPage();
            }
        }
    };
}

function getShellSidebarCollapseMode(shell) {
    const mode = shell.sidebarCollapseMode || "auto";

    if(mode == "auto") {
        return getPlatform() == "windows" ? "compact" : "hidden";
    }

    return mode;
}

function applyShellSidebarState(shell) {
    if(!shell.root) {
        return;
    }

    if(isOverlaySidebar(shell) || isPageSidebar(shell)) {
        shell.root.classList.remove("adl-app-sidebar-compact", "adl-app-sidebar-collapsed");
        return;
    }

    const compact = !shell.sidebarVisible && getShellSidebarCollapseMode(shell) == "compact";
    const hidden = !shell.sidebarVisible && !compact;

    shell.root.classList.toggle("adl-app-sidebar-compact", compact);
    shell.root.classList.toggle("adl-app-sidebar-collapsed", hidden);
}

function getShellTitleAlign(shell) {
    if(shell.titleAlign == "start" || shell.titleAlign == "center") {
        return shell.titleAlign;
    }

    return getPlatform() == "linux" ? "start" : "center";
}

function getShellSurfaceStyle(shell) {
    if(shell.surfaceStyle == "grouped" || shell.surfaceStyle == "view") {
        return shell.surfaceStyle;
    }

    return getPlatform() == "linux" ? "grouped" : "view";
}

function getShellTabsPlacement(shell) {
    const config = shell.tabsConfig;

    if(!config) {
        return null;
    }

    let placement = config.placement || "auto";

    if(placement == "auto") {
        placement = getPlatform() == "windows" ? "header" : "strip";
    }

    return placement == "header" ? "header" : "strip";
}

function updateShellTabs(shell) {
    const config = shell.tabsConfig;

    if(!config) {
        if(shell.tabsElement && shell.tabsElement.parentElement) {
            shell.tabsElement.parentElement.removeChild(shell.tabsElement);
        }

        if(shell.tabStripElement) {
            shell.tabStripElement.style.display = "none";
        }

        shell.root.classList.remove("adl-app-has-tabs-strip");
        shell.tabsCenter = null;
        shell.tabsPlacement = null;
        shell.tabsConfigDirty = false;

        return;
    }

    if(!shell.tabsElement) {
        if(config.widget && config.widget.element) {
            shell.tabsWidget = config.widget;
            shell.tabsElement = config.widget.element;
        } else {
            shell.tabsElement = createClassedElement("div", "adl-tabs");

            shell.tabsWidget = addTabs({
                element: shell.tabsElement,
                items: config.items || [],
                activeId: config.activeId,
                showNewTab: config.showNewTab,
                onSelect: config.onSelect,
                onClose: config.onClose,
                onNewTab: config.onNewTab
            });

            shell.tabsCreatedByShell = true;
        }

        shell.tabs = shell.tabsWidget;
    }

    if(shell.tabsWidget && shell.tabsConfigDirty) {
        if(config.items) {
            shell.tabsWidget.setItems(config.items);
        }

        if(typeof config.showNewTab !== "undefined" && shell.tabsWidget.setShowNewTab) {
            shell.tabsWidget.setShowNewTab(config.showNewTab);
        }

        if("activeId" in config && shell.tabsWidget.setActive) {
            shell.tabsWidget.setActive(config.activeId);
        }

        shell.tabsConfigDirty = false;
    }

    const placement = getShellTabsPlacement(shell);

    shell.tabsPlacement = placement;

    if(placement == "header") {
        shell.tabsCenter = shell.tabsElement;
        shell.tabsElement.classList.add("adl-tabs-header");
        shell.tabsElement.classList.remove("adl-tabs-strip");
        shell.root.classList.remove("adl-app-has-tabs-strip");

        if(shell.tabStripElement) {
            shell.tabStripElement.style.display = "none";
        }
    } else {
        shell.tabsCenter = null;
        shell.tabsElement.classList.add("adl-tabs-strip");
        shell.tabsElement.classList.remove("adl-tabs-header");

        if(!shell.tabStripElement) {
            shell.tabStripElement = createClassedElement("div", "adl-app-tab-strip");
            shell.root.appendChild(shell.tabStripElement);
        }

        shell.tabStripElement.style.display = "";

        if(shell.tabsElement.parentElement !== shell.tabStripElement) {
            shell.tabStripElement.appendChild(shell.tabsElement);
        }

        shell.root.classList.add("adl-app-has-tabs-strip");
    }
}

function renderAppShellChrome(shell) {
    const platform = getPlatform();
    const wco = isWcoActive();
    const overlay = isOverlaySidebar(shell);
    const page = isPageSidebar(shell);
    const pageContent = page && !!shell.narrowPageContent;
    const pageSidebarPage = page && !pageContent;

    applyShellSidebarState(shell);
    updateShellTabs(shell);

    const titleAlign = getShellTitleAlign(shell);

    shell.root.classList.toggle("adl-app-title-start", titleAlign == "start");
    shell.root.classList.toggle("adl-app-title-center", titleAlign == "center");

    const surfaceStyle = getShellSurfaceStyle(shell);

    shell.root.classList.toggle("adl-app-surface-grouped", surfaceStyle == "grouped");
    shell.root.classList.toggle("adl-app-surface-view", surfaceStyle == "view");

    shell.sidebarOverlayActive = overlay;
    shell.sidebarPageActive = page;
    shell.root.classList.toggle("adl-app-sidebar-overlay", overlay);
    shell.root.classList.toggle("adl-app-sidebar-page", page);
    shell.root.classList.toggle("adl-app-narrow-sidebar", pageSidebarPage);
    shell.root.classList.toggle("adl-app-narrow-content", pageContent);

    if(overlay) {
        shell.root.classList.toggle("adl-app-sidebar-overlay-open", !!shell.sidebarOverlayOpen);
    } else {
        shell.sidebarOverlayOpen = false;
        shell.root.classList.remove("adl-app-sidebar-overlay-open");
    }

    if(shell.sidebarElement) {
        if(overlay) {
            shell.sidebarElement.inert = !shell.sidebarOverlayOpen;
            shell.sidebarElement.setAttribute("aria-hidden", shell.sidebarOverlayOpen ? "false" : "true");
        } else if(pageContent) {
            shell.sidebarElement.inert = true;
            shell.sidebarElement.setAttribute("aria-hidden", "true");
        } else {
            shell.sidebarElement.inert = false;
            shell.sidebarElement.removeAttribute("aria-hidden");
        }
    }

    const contentInert = (overlay && shell.sidebarOverlayOpen) || pageSidebarPage;
    const overlayTargets = [shell.chrome, shell.tabStripElement, shell.contentElement, shell.bottomBarElement, shell.adUnitElement];

    for(let i = 0; i < overlayTargets.length; i++) {
        if(overlayTargets[i]) {
            overlayTargets[i].inert = contentInert;
        }
    }

    if(shell.sidebarChrome) {
        shell.sidebarChrome.inert = pageContent;
    }

    const hasSidebar = !!shell.sidebar;
    const chromeStyle = (shell.sidebar && shell.sidebar.chromeStyle) || "auto";
    let split = false;

    if(hasSidebar && !overlay && !page) {
        if(chromeStyle == "split") {
            split = true;
        } else if(chromeStyle == "auto") {
            split = platform == "linux" || platform == "mac";
        }
    }

    const merged = platform == "linux" || split || !wco;
    const compactSidebar = !shell.sidebarVisible && getShellSidebarCollapseMode(shell) == "compact";
    const togglePlacement = (shell.sidebar && shell.sidebar.togglePlacement) || "auto";
    const toolbarToggle = togglePlacement == "toolbar" || (togglePlacement == "auto" && (platform == "linux" || platform == "mac"));
    const toggleInSidebar = !overlay && !page && split && !toolbarToggle && (shell.sidebarVisible || compactSidebar);
    const titlebarItems = shell.titlebarItems || buildAutoTitlebarItems(shell);
    const effectiveTitlebarItems = wco ? titlebarItems : [];
    let sidebarHeaderItems = [];
    let toolbarPrefix = [];

    if(hasSidebar && shell.sidebar.collapsible && shell.showSidebarToggle && !page) {
        if(toggleInSidebar) {
            sidebarHeaderItems.push(buildSidebarToggleItem(shell));
        } else {
            toolbarPrefix.push(buildSidebarToggleItem(shell));
        }
    }

    if(pageContent) {
        toolbarPrefix.push(buildSidebarBackItem(shell));
    }

    const sidebarHeaderRendered = (page || (split && platform != "mac")) && !!shell.sidebar.header;

    if(sidebarHeaderRendered) {
        sidebarHeaderItems = sidebarHeaderItems.concat(buildSidebarHeaderItems(shell.sidebar.header));
    } else if(hasSidebar && shell.sidebar.header) {
        toolbarPrefix = toolbarPrefix.concat(buildSidebarFallbackItems(shell.sidebar.header));
    }

    let toolbarItems = toolbarPrefix.concat(shell.toolbarItems || []);

    shell.root.classList.toggle("adl-app-split", split);
    shell.root.classList.toggle("adl-app-split-wco", split && wco);
    shell.root.classList.toggle("adl-app-sidebar-page-header", page && sidebarHeaderItems.length > 0);

    shell.sidebarChrome.innerHTML = "";

    if(wco && (split || page)) {
        shell.sidebarChrome.classList.add("adl-window-drag");
    } else {
        shell.sidebarChrome.classList.remove("adl-window-drag");
    }

    if((split || page) && sidebarHeaderItems.length > 0) {
        addToolbar({
            element: shell.sidebarChrome,
            items: sidebarHeaderItems
        });
    }

    if(shell.secondaryToolbarElement && shell.secondaryToolbarElement.parentNode) {
        shell.secondaryToolbarElement.parentNode.removeChild(shell.secondaryToolbarElement);
    }

    shell.root.classList.remove("adl-app-has-secondary");
    shell.secondaryToolbarElement = null;

    shell.chrome.innerHTML = "";
    shell.titlebarElement = null;
    shell.toolbarElement = null;

    const centerElement = shell.tabsCenter || shell.center;
    const titlebarRenderItems = merged ? [] : (centerElement ? insertShellCenterItem(effectiveTitlebarItems, centerElement) : applyPlatformTitlebarItems(effectiveTitlebarItems));
    const showTitlebar = !merged && titlebarRenderItems.length > 0;

    if(showTitlebar) {
        const titlebar = createClassedElement("div", "adl-app-titlebar");

        if(wco) {
            if(split && platform == "mac") {
                titlebar.classList.add("adl-window-drag");
            } else {
                titlebar.classList.add("adl-main-app-toolbar");
            }
        }

        shell.chrome.appendChild(titlebar);

        addToolbar({
            element: titlebar,
            items: titlebarRenderItems
        });

        shell.titlebarElement = titlebar;
    }

    const toolbar = createClassedElement("div", "adl-app-toolbar");

    if(wco && !showTitlebar) {
        if(split && platform == "mac") {
            toolbar.classList.add("adl-window-drag");
        } else {
            toolbar.classList.add("adl-main-app-toolbar");
        }
    }

    shell.chrome.appendChild(toolbar);

    let items = toolbarItems;

    if(merged) {
        if(split && platform == "mac" && !centerElement) {
            items = mergeShellChromeItemsLeftTitle(toolbarItems, effectiveTitlebarItems);
        } else {
            items = mergeShellChromeItems(toolbarItems, effectiveTitlebarItems, centerElement);
        }
    }

    addToolbar({
        element: toolbar,
        items: items
    });

    shell.toolbarElement = toolbar;
    shell.renderedToolbarItems = items;
    shell.secondaryToolbarElement = null;

    if(shell.secondaryToolbarItems && shell.secondaryToolbarItems.length > 0) {
        const secondaryToolbar = createClassedElement("div", "adl-app-secondary-toolbar");

        shell.root.appendChild(secondaryToolbar);

        addToolbar({
            element: secondaryToolbar,
            items: shell.secondaryToolbarItems
        });

        shell.secondaryToolbarElement = secondaryToolbar;
        shell.root.classList.add("adl-app-has-secondary");
    }

    if(shell.secondaryToolbarElement) {
        shell.secondaryToolbarElement.inert = contentInert;
    }

    const connectedTabs = platform == "windows" && shell.tabsPlacement == "header" && !!shell.titlebarElement && !!shell.tabsElement && shell.titlebarElement.contains(shell.tabsElement);

    shell.root.classList.toggle("adl-app-tabs-connected", connectedTabs);

    scheduleShellToolbarFit(shell);
    scheduleShellTitleFit(shell);
    syncShellSurfaceColor(shell);

    if(shell.tabsWidget && shell.tabsWidget.getActiveId && shell.tabsWidget.scrollTo) {
        const activeId = shell.tabsWidget.getActiveId();

        if(activeId) {
            shell.tabsWidget.scrollTo(activeId);
        }
    }
}

function fitShellToolbar(shell) {
    if(!shell.overflowEnabled || !shell.toolbarElement || !shell.renderedToolbarItems) {
        return;
    }

    const split = splitShellItems(shell.renderedToolbarItems);
    const leading = split.leading.slice();
    const divider = split.divider;
    const trailing = split.trailing.slice();
    const overflow = [];
    const moreButton = {
        type: "button",
        icon: "ic_fluent_more_horizontal_20_regular",
        title: "More",
        menu: {
            title: "More",
            items: []
        }
    };

    function render() {
        const tabsInToolbar = !!(shell.tabsElement && shell.toolbarElement.contains(shell.tabsElement));
        const tabsScrollLeft = tabsInToolbar ? shell.tabsElement.scrollLeft : 0;
        const items = leading.slice();

        if(overflow.length > 0) {
            items.push(moreButton);
        }

        if(divider) {
            items.push(divider);
        }

        for(let i = 0; i < trailing.length; i++) {
            items.push(trailing[i]);
        }

        shell.toolbarElement.innerHTML = "";

        addToolbar({
            element: shell.toolbarElement,
            items: items
        });

        if(tabsInToolbar && shell.toolbarElement.contains(shell.tabsElement)) {
            shell.tabsElement.scrollLeft = tabsScrollLeft;
        }
    }

    function isOverflowing() {
        const toolbar = shell.toolbarElement.querySelector(".adl-toolbar");

        if(!toolbar || toolbar.clientWidth <= 0) {
            return false;
        }

        return toolbar.scrollWidth > (toolbar.clientWidth + 1);
    }

    render();

    while(isOverflowing()) {
        let moveIndex = -1;

        for(let i = leading.length - 1; i >= 0; i--) {
            const item = leading[i];

            if(item && item.type == "button" && !item.label && !item.pin && item.title && item.icon && (item.func || item.menu)) {
                moveIndex = i;
                break;
            }
        }

        if(moveIndex == -1) {
            break;
        }

        const moved = leading.splice(moveIndex, 1)[0];

        overflow.unshift(moved);

        moreButton.menu.items = [];

        for(let i = 0; i < overflow.length; i++) {
            const item = overflow[i];
            const menuItem = {
                title: item.title || "Action",
                icon: item.icon
            };

            if(item.iconColor) {
                menuItem.iconColor = item.iconColor;
            }

            if(item.menu) {
                menuItem.menu = item.menu;
            }

            if(item.func) {
                menuItem.func = item.func;
            }

            moreButton.menu.items.push(menuItem);
        }

        render();
    }

    scheduleShellTitleFit(shell);
}

function scheduleShellToolbarFit(shell) {
    if(!shell.overflowEnabled) {
        return;
    }

    if(shell.fitTimeout) {
        clearTimeout(shell.fitTimeout);
    }

    shell.fitTimeout = setTimeout(function() {
        shell.fitTimeout = null;
        fitShellToolbar(shell);
    }, 0);
}

function fitShellTitle(shell) {
    if(!shell || !shell.root || !shell.chrome) {
        return;
    }

    shell.root.classList.remove("adl-app-title-window");

    if(getPlatform() != "linux" || (shell.titleAlign && shell.titleAlign != "auto")) {
        return;
    }

    const minWindowWidth = 500;
    const clearance = 8;

    if(shell.root.getBoundingClientRect().width < minWindowWidth) {
        return;
    }

    const title = shell.chrome.querySelector(".adl-toolbar-item-center .adl-toolbar-title");

    if(!title || !shell.title || title.textContent.trim() != String(shell.title).trim()) {
        return;
    }

    const titleItem = title.closest(".adl-toolbar-item");
    const toolbar = title.closest(".adl-toolbar");

    if(!titleItem || !toolbar) {
        return;
    }

    const chromeRect = shell.chrome.getBoundingClientRect();

    if(chromeRect.width < minWindowWidth) {
        return;
    }

    let textWidth = title.scrollWidth;

    if(typeof document.createRange == "function") {
        const range = document.createRange();

        range.selectNodeContents(title);
        textWidth = range.getBoundingClientRect().width || textWidth;
    }

    const titleWidth = Math.min(textWidth + 8, Math.min(window.innerWidth * 0.4, 420));
    const center = chromeRect.left + chromeRect.width / 2;
    const titleLeft = center - titleWidth / 2;
    const titleRight = center + titleWidth / 2;
    const children = Array.prototype.slice.call(toolbar.children);
    const titleIndex = children.indexOf(titleItem);

    if(titleIndex < 0) {
        return;
    }

    const toolbarRect = toolbar.getBoundingClientRect();
    let leadingRight = toolbarRect.left;
    let trailingLeft = toolbarRect.right;

    for(let i = 0; i < titleIndex; i++) {
        const rect = children[i].getBoundingClientRect();

        if(rect.width > 0 || rect.height > 0) {
            leadingRight = Math.max(leadingRight, rect.right);
        }
    }

    for(let i = titleIndex + 1; i < children.length; i++) {
        const rect = children[i].getBoundingClientRect();

        if(rect.width > 0 || rect.height > 0) {
            trailingLeft = Math.min(trailingLeft, rect.left);
        }
    }

    const fits = titleLeft >= leadingRight + clearance && titleRight <= trailingLeft - clearance;

    shell.root.classList.toggle("adl-app-title-window", fits);
}

function scheduleShellTitleFit(shell) {
    if(shell.titleFitTimeout) {
        clearTimeout(shell.titleFitTimeout);
    }

    shell.titleFitTimeout = setTimeout(function() {
        shell.titleFitTimeout = null;
        fitShellTitle(shell);
    }, 0);
}

function syncShellSurfaceColor(shell) {
    if(getPlatform() != "linux" || !shell || !shell.chrome) {
        return;
    }

    const metaThemeColor = document.querySelector("meta[name=theme-color]");

    if(!metaThemeColor) {
        return;
    }

    const color = getComputedStyle(shell.chrome).backgroundColor;

    if(color && color != "rgba(0, 0, 0, 0)") {
        metaThemeColor.setAttribute("content", color);
    }
}

function updateAppShells() {
    for(let i = 0; i < adlAppShells.length; i++) {
        renderAppShellChrome(adlAppShells[i]);
    }
}

export function addAppShell(options) {
    if(!options) {
        options = {};
    }

    if(!adlIsInit) {
        initADL();
    }

    let root = options.element || null;

    if(!root) {
        root = createClassedElement("div", "adl-grid-wrapper adl-app-shell");
        document.body.appendChild(root);
    } else {
        root.classList.add("adl-app-shell");
        root.innerHTML = "";
    }

    const shell = {
        root: root,
        sidebarChrome: createClassedElement("div", "adl-app-sidebar-chrome"),
        chrome: createClassedElement("div", "adl-app-chrome"),
        contentElement: createClassedElement("div", "adl-app-content"),
        sidebarElement: null,
        bottomBarElement: null,
        adUnitElement: null,
        title: options.title || "",
        titleAlign: options.titleAlign || "auto",
        titleFitTimeout: null,
        surfaceStyle: options.surfaceStyle || "auto",
        icon: options.icon || null,
        center: options.center || null,
        toolbarItems: options.toolbar ? (options.toolbar.items || []) : [],
        titlebarItems: options.titlebar ? (options.titlebar.items || []) : null,
        secondaryToolbarItems: options.secondaryToolbar ? (options.secondaryToolbar.items || []) : [],
        sidebar: options.sidebar || null,
        sidebarVisible: true,
        sidebarOverlayBreakpoint: (options.sidebar && typeof options.sidebar.overlayBreakpoint !== "undefined") ? options.sidebar.overlayBreakpoint : 600,
        sidebarOverlayWidth: (options.sidebar && options.sidebar.overlayWidth) ? options.sidebar.overlayWidth : 320,
        sidebarOverlayOpen: false,
        sidebarOverlayActive: false,
        sidebarPageActive: false,
        narrowPageContent: false,
        backHandler: null,
        sidebarCollapseMode: (options.sidebar && options.sidebar.collapseMode) ? options.sidebar.collapseMode : "auto",
        sidebarCompactWidth: (options.sidebar && options.sidebar.compactWidth) ? options.sidebar.compactWidth : 64,
        tabsConfig: options.tabs || null,
        tabsConfigDirty: !!options.tabs,
        tabsWidget: null,
        tabsElement: null,
        tabsCreatedByShell: false,
        tabStripElement: null,
        tabsPlacement: null,
        tabsCenter: null,
        tabs: null,
        showSidebarToggle: options.sidebarToggle !== false,
        overflowEnabled: options.toolbarOverflow !== false,
        createdRoot: !options.element
    };

    if(options.sidebar) {
        root.classList.add("adl-app-has-sidebar");
        shell.sidebarElement = createClassedElement("div", "adl-app-sidebar");

        if(options.sidebar.element) {
            shell.sidebarElement.appendChild(options.sidebar.element);
        }

        if(options.sidebar.width) {
            root.style.setProperty("--adl-app-sidebar-width", options.sidebar.width + "px");
        }

        root.style.setProperty("--adl-app-sidebar-compact-width", shell.sidebarCompactWidth + "px");
        root.style.setProperty("--adl-app-sidebar-overlay-width", shell.sidebarOverlayWidth + "px");

        shell.sidebarScrim = createClassedElement("div", "adl-app-sidebar-scrim");

        shell.sidebarScrim.onclick = function() {
            shell.setSidebarOverlayOpen(false);
        };

        root.appendChild(shell.sidebarScrim);

        shell.sidebarClickListener = function(e) {
            if(!isOverlaySidebar(shell) || !shell.sidebarOverlayOpen) {
                return;
            }

            let target = e.target;

            if(target && target.closest) {
                const control = target.closest("button, a, input, select, textarea, .adl-sidebar-caret, .adl-sidebar-item-action, .adl-sidebar-item-expandable");

                if(control) {
                    return;
                }
            }

            while(target && target != shell.sidebarElement) {
                if(target.classList && target.classList.contains("adl-sidebar-item")) {
                    shell.setSidebarOverlayOpen(false);
                    return;
                }

                target = target.parentElement;
            }
        };

        shell.sidebarElement.addEventListener("click", shell.sidebarClickListener);

        if(options.sidebar.visible === false) {
            shell.sidebarVisible = false;
            applyShellSidebarState(shell);
        }
    } else {
        root.classList.add("adl-app-no-sidebar");
    }

    if(options.content) {
        shell.contentElement.appendChild(options.content);
    }

    root.appendChild(shell.sidebarChrome);
    root.appendChild(shell.chrome);

    if(shell.sidebarElement) {
        root.appendChild(shell.sidebarElement);
    }

    root.appendChild(shell.contentElement);

    if(options.bottomBar) {
        shell.bottomBarElement = createClassedElement("div", "adl-app-bottombar");

        if(options.bottomBar !== true) {
            shell.bottomBarElement.appendChild(options.bottomBar);
        }

        root.appendChild(shell.bottomBarElement);
        root.classList.add("adl-app-has-bottom");
    }

    if(options.adUnit) {
        shell.adUnitElement = createClassedElement("div", "adl-app-adunit");

        if(options.adUnit !== true) {
            shell.adUnitElement.appendChild(options.adUnit);
        }

        root.appendChild(shell.adUnitElement);
        root.classList.add("adl-app-has-adunit");
    }

    shell.scrollElement = options.scrollElement || null;

    if(!shell.scrollElement && options.content && options.content.addEventListener) {
        shell.scrollElement = options.content;
    }

    shell.refreshScrollState = function() {
        if(!shell.root) {
            return;
        }

        const scrolled = shell.scrollElement ? shell.scrollElement.scrollTop > 0 : false;

        shell.root.classList.toggle("adl-app-scrolled", scrolled);
    };

    if(shell.scrollElement) {
        shell.scrollElement.addEventListener("scroll", shell.refreshScrollState, {
            passive: true
        });
    }

    shell.sidebarScrollElement = (options.sidebar && options.sidebar.scrollElement) ? options.sidebar.scrollElement : null;

    shell.refreshSidebarScrollState = function() {
        if(!shell.root) {
            return;
        }

        let scrolled = false;
        const target = shell.sidebarScrollElement || shell.sidebarElement;

        if(target) {
            if(target.scrollTop > 0) {
                scrolled = true;
            } else if(target.querySelectorAll) {
                const nodes = target.querySelectorAll("*");

                for(let i = 0; i < nodes.length; i++) {
                    if(nodes[i].scrollTop > 0) {
                        scrolled = true;
                        break;
                    }
                }
            }
        }

        shell.root.classList.toggle("adl-app-sidebar-scrolled", scrolled);
    };

    if(shell.sidebarScrollElement) {
        shell.sidebarScrollElement.addEventListener("scroll", shell.refreshSidebarScrollState, {
            passive: true
        });
    } else if(shell.sidebarElement) {
        shell.sidebarScrollListener = function(e) {
            const target = e.target;

            if(target && typeof target.scrollTop === "number") {
                shell.root.classList.toggle("adl-app-sidebar-scrolled", target.scrollTop > 0);
            }
        };

        shell.sidebarElement.addEventListener("scroll", shell.sidebarScrollListener, true);
    }

    shell.setChrome = function(chromeOptions) {
        if(!chromeOptions) {
            chromeOptions = {};
        }

        if("title" in chromeOptions) {
            shell.title = chromeOptions.title || "";
        }

        if("titleAlign" in chromeOptions) {
            shell.titleAlign = chromeOptions.titleAlign || "auto";
        }

        if("surfaceStyle" in chromeOptions) {
            shell.surfaceStyle = chromeOptions.surfaceStyle || "auto";
        }

        if("icon" in chromeOptions) {
            shell.icon = chromeOptions.icon || null;
        }

        if("center" in chromeOptions) {
            shell.center = chromeOptions.center || null;
        }

        if("toolbar" in chromeOptions) {
            shell.toolbarItems = (chromeOptions.toolbar && chromeOptions.toolbar.items) || [];
        }

        if("titlebar" in chromeOptions) {
            shell.titlebarItems = (chromeOptions.titlebar && chromeOptions.titlebar.items) || [];
        }

        if("secondaryToolbar" in chromeOptions) {
            shell.secondaryToolbarItems = (chromeOptions.secondaryToolbar && chromeOptions.secondaryToolbar.items) || [];
        }

        if("tabs" in chromeOptions) {
            shell.tabsConfig = chromeOptions.tabs || null;
            shell.tabsConfigDirty = true;
        }

        renderAppShellChrome(shell);
    };

    shell.setSidebarOverlayOpen = function(open) {
        if(!isOverlaySidebar(shell)) {
            return;
        }

        shell.sidebarOverlayOpen = !!open;
        shell.root.classList.toggle("adl-app-sidebar-overlay-open", shell.sidebarOverlayOpen);

        if(shell.sidebarElement) {
            shell.sidebarElement.inert = !shell.sidebarOverlayOpen;
            shell.sidebarElement.setAttribute("aria-hidden", shell.sidebarOverlayOpen ? "false" : "true");
        }

        renderAppShellChrome(shell);
    };

    shell.showContentPage = function() {
        if(!isPageSidebar(shell) || shell.narrowPageContent) {
            return;
        }

        shell.narrowPageContent = true;
        renderAppShellChrome(shell);
    };

    shell.showSidebarPage = function() {
        if(!isPageSidebar(shell) || !shell.narrowPageContent) {
            return;
        }

        shell.narrowPageContent = false;
        renderAppShellChrome(shell);
    };

    shell.isContentPage = function() {
        return isPageSidebar(shell) && !!shell.narrowPageContent;
    };

    shell.isSidebarPage = function() {
        return isPageSidebar(shell) && !shell.narrowPageContent;
    };

    shell.setBackHandler = function(handler) {
        shell.backHandler = typeof handler == "function" ? handler : null;
    };

    shell.handleBack = function() {
        if(isPageSidebar(shell) && shell.narrowPageContent) {
            shell.showSidebarPage();
            return true;
        }

        if(isOverlaySidebar(shell) && shell.sidebarOverlayOpen) {
            shell.setSidebarOverlayOpen(false);
            return true;
        }

        return false;
    };

    shell.setSidebarVisible = function(visible) {
        if(isOverlaySidebar(shell)) {
            shell.setSidebarOverlayOpen(!!visible);
            return;
        }

        if(isPageSidebar(shell)) {
            if(visible) {
                shell.showSidebarPage();
            } else {
                shell.showContentPage();
            }

            return;
        }

        shell.sidebarVisible = !!visible;

        applyShellSidebarState(shell);
        renderAppShellChrome(shell);
        shell.refreshSidebarScrollState();
    };

    shell.toggleSidebar = function() {
        if(isOverlaySidebar(shell)) {
            shell.setSidebarOverlayOpen(!shell.sidebarOverlayOpen);
            return;
        }

        if(isPageSidebar(shell)) {
            if(shell.narrowPageContent) {
                shell.showSidebarPage();
            } else {
                shell.showContentPage();
            }

            return;
        }

        shell.setSidebarVisible(!shell.sidebarVisible);
    };

    shell.destroy = function() {
        const index = adlAppShells.indexOf(shell);

        if(index > -1) {
            adlAppShells.splice(index, 1);
        }

        if(shell.wcoListener && typeof navigator !== "undefined" && navigator.windowControlsOverlay && navigator.windowControlsOverlay.removeEventListener) {
            navigator.windowControlsOverlay.removeEventListener("geometrychange", shell.wcoListener);
        }

        if(shell.scrollElement && shell.refreshScrollState) {
            shell.scrollElement.removeEventListener("scroll", shell.refreshScrollState);
        }

        if(shell.sidebarScrollElement && shell.refreshSidebarScrollState) {
            shell.sidebarScrollElement.removeEventListener("scroll", shell.refreshSidebarScrollState);
        }

        if(shell.sidebarElement && shell.sidebarScrollListener) {
            shell.sidebarElement.removeEventListener("scroll", shell.sidebarScrollListener, true);
        }

        if(shell.sidebarElement && shell.sidebarClickListener) {
            shell.sidebarElement.removeEventListener("click", shell.sidebarClickListener);
        }

        if(shell.overlayKeyListener) {
            document.removeEventListener("keydown", shell.overlayKeyListener);
        }

        if(shell.sidebarScrim && shell.sidebarScrim.parentElement) {
            shell.sidebarScrim.parentElement.removeChild(shell.sidebarScrim);
        }

        if(shell.tabsWidget && shell.tabsCreatedByShell && shell.tabsWidget.destroy) {
            if(shell.tabsElement && shell.tabsElement.parentElement) {
                shell.tabsElement.parentElement.removeChild(shell.tabsElement);
            }

            shell.tabsWidget.destroy();
        }

        if(shell.tabStripElement && shell.tabStripElement.parentElement) {
            shell.tabStripElement.parentElement.removeChild(shell.tabStripElement);
        }

        if(shell.root) {
            shell.root.classList.remove("adl-app-tabs-connected");
        }

        if(shell.resizeListener) {
            window.removeEventListener("resize", shell.resizeListener);
        }

        if(shell.fitTimeout) {
            clearTimeout(shell.fitTimeout);
        }

        if(shell.titleFitTimeout) {
            clearTimeout(shell.titleFitTimeout);
        }

        if(shell.createdRoot && shell.root && shell.root.parentElement) {
            shell.root.parentElement.removeChild(shell.root);
        }
    };

    if(typeof navigator !== "undefined" && navigator.windowControlsOverlay && navigator.windowControlsOverlay.addEventListener) {
        shell.wcoListener = function() {
            renderAppShellChrome(shell);
        };

        navigator.windowControlsOverlay.addEventListener("geometrychange", shell.wcoListener);
    }

    shell.resizeListener = function() {
        const overlay = isOverlaySidebar(shell);
        const page = isPageSidebar(shell);

        if(overlay != shell.sidebarOverlayActive || page != shell.sidebarPageActive) {
            shell.sidebarOverlayOpen = false;

            if(page && !shell.sidebarPageActive) {
                shell.narrowPageContent = false;
            }

            renderAppShellChrome(shell);
        } else {
            scheduleShellToolbarFit(shell);
        }

        scheduleShellTitleFit(shell);
    };

    window.addEventListener("resize", shell.resizeListener);

    if(options.sidebar) {
        shell.overlayKeyListener = function(e) {
            if(e.key == "Escape" && shell.sidebarOverlayOpen) {
                shell.setSidebarOverlayOpen(false);
                e.preventDefault();
            }
        };

        document.addEventListener("keydown", shell.overlayKeyListener);
    }

    adlAppShells.push(shell);

    renderAppShellChrome(shell);
    shell.refreshScrollState();
    shell.refreshSidebarScrollState();

    return shell;
}

export function pickColor(options) {
    if(!adlIsInit) {
        initADL();
    }

    let pendingColorChoice = null;

    let colors = options.colors || null;

    pendingColorChoice = options.default || null;

    const pickerHolder = createColorSwatches(function(color) {

        let shouldDismiss = false;

        if(!options.element) {
            if(!options.withInput) {
                shouldDismiss = true;
            }
        }

        if(shouldDismiss) {
            dismissDialogWindow(null);
            options.callback(color);
        } else {
            pendingColorChoice = color;

            if(options.element) {
                options.callback(color);
            }
        }
            
            
    }, colors, options.withInput, options.default);

    const pickerButtons = [];

    if(!options.element) {
        pickerButtons.push({
            text: "Cancel"
        });
    }

    if(options.withInput) {
        pickerButtons.push({
            text: "Pick",
            func: function(){
                options.callback(pendingColorChoice);
            }
        });
    }

    const opts = {
        title: "Pick Color",
        customElement: pickerHolder,
        buttons: pickerButtons
    };

    if(options.element) {
        opts.holder = options.element;
    }

    showDialog(opts);
}

function createColorSwatches(callback, colors, withInput, defColor) {

    if(!colors) {
        colors = DEFAULT_COLORPICKER_OPTIONS;
    }

    let colorsPerRow = 0;

    for(let i = 0; i < colors.length; i++) {
        let row = colors[i];

        if(row.length > colorsPerRow) {
            colorsPerRow = row.length;
        }
    }

    let pickerHolder = document.createElement("div");
    pickerHolder.className = "adlColorPicker";

    let colTemp = "";

    for(let n = 0; n < colorsPerRow; n++) {
        colTemp += "1fr ";
    }

    pickerHolder.style.gridTemplateColumns = colTemp.trim();

    const allSwatches = [];

    for(let i = 0; i < colors.length; i++) {
        const row = colors[i];

        for(let j = 0; j < row.length; j++) {
            const color = row[j];

            const swatch = document.createElement("div");
            swatch.className = "adlColorPickerSwatch adlGamepadSelectable";
            swatch.colorRef = color;
            swatch.callbackRef = callback;
            swatch.onclick = onSwatchSelected;
            swatch.style.backgroundColor = color;

            pickerHolder.appendChild(swatch);
            allSwatches.push(swatch);
        }

    }

    if(withInput) {
        const inputRow = document.createElement("div");
        inputRow.style.gridColumn = "1 / span " + colorsPerRow;
        inputRow.className = "adlColorPickerInputHolder";

        const inputHexHeader = document.createElement("div");
        inputHexHeader.className = "adlColorPickerHexHeader";
        inputHexHeader.innerHTML = "Hex";
        inputRow.appendChild(inputHexHeader);

        const inputHexTextInput = document.createElement("input");
        inputHexTextInput.type = "text";
        inputHexTextInput.className = "adl";
        inputHexTextInput.placeholder = "Hex";

        if(defColor) {
            inputHexTextInput.value = defColor;
        }

        inputRow.appendChild(inputHexTextInput);

        const inputInput = document.createElement("input");
        inputInput.type = "color";

        if(defColor) {
            inputInput.value = defColor;
        }

        inputInput.oninput = function(){
            callback(this.value);
            inputHexTextInput.value = this.value;
        };

        inputHexTextInput.oninput = function(){
            const val = this.value.trim();

            if(val.length == 7 && val.indexOf("#") == 0) {
                callback(val);
                inputInput.value = val;
            }
        };

        inputRow.appendChild(inputInput);

        pickerHolder.appendChild(inputRow);

        for(let i = 0; i < allSwatches.length; i++) {
            const sr = allSwatches[i];
            sr.textInputRef = inputHexTextInput;
            sr.colorInputRef = inputInput;
        }
    }

    return pickerHolder;
}

function onSwatchSelected() {
    const color = this.colorRef;
    const callback = this.callbackRef;

    callback(color);

    if(this.textInputRef) {
        this.textInputRef.value = color;
    }

    if(this.colorInputRef) {
        this.colorInputRef.value = color;
    }
}

export function showList(options) {

    if(!options || !options.options) {
        return;
    }

    if(!adlIsInit) {
        initADL();
    }

    for(let i = 0; i < options.options.length; i++) {
        const item = options.options[i];
        formatNativeListOptionForADL(item, options);
    }

    const dialogOpts = {
        list: options.options,
        title: options.title || null,
        flyout: options.flyout || undefined,
        holder: options.element || undefined
    };

    if(dialogOpts.cancelText || (!options.flyout && !options.element)) {
        dialogOpts.buttons = [
            {
                text: options.cancelText || "Dismiss",
                func: function() {
                    dismissDialogWindow();

                    if(options.onSelection) {
                        options.onSelection(null);
                    }
                }
            }
        ];
    }

    showDialog(dialogOpts);
}

function formatNativeListOptionForADL(item, options) {
    if(item.func || !item.tag || !options.onSelection) {
        return;
    }

    item.func = function() {
        options.onSelection(item.tag);
    };
}

/**
 * @deprecated
 */
function getADLVersion() {
    console.warn("getADLVersion depreciated");
    return null;
}

/**
 * @deprecated
 */
function getIoniconVersion() {
    console.warn("getIoniconVersion depreciated");
    return null;
}

/**
 * @deprecated
 */
function showVRMenu() {
    console.warn("showVRMenu depreciated");
}

/**
 * @deprecated
 */
function createCanvasMenu() {
    console.warn("createCanvasMenu depreciated");
}

export function showAlert(message) {
    if(!adlIsInit) {
        initADL();
    }

    showDialog({
        message: message
    });
}

export function showAlertWithTitle(message, title) {
    if(!adlIsInit) {
        initADL();
    }

    showDialog({
        message: message,
        title: title
    });
}

export function showChoice(message, choice1, choice2, callback1, callback2) {
    if(!adlIsInit) {
        initADL();
    }
    
    showDialog({
        message: message,
        buttons: [
            {
                text: choice1,
                func: callback1
            },
            {
                text: choice2,
                func: callback2
            }
        ]
    });
}

const ADL_DIALOG_FOCUSABLE = "a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex=\"-1\"])";

function getADLDialogFocusableElements() {
    if(!adlDialog) {
        return [];
    }

    const elements = adlDialog.querySelectorAll(ADL_DIALOG_FOCUSABLE);
    const focusable = [];

    for(let i = 0; i < elements.length; i++) {
        if(elements[i].getClientRects().length > 0) {
            focusable.push(elements[i]);
        }
    }

    return focusable;
}

function focusADLDialog() {
    if(!adlDialogIsOpen || !adlDialog) {
        return;
    }

    const focusable = getADLDialogFocusableElements();

    if(focusable.length > 0) {
        try {
            focusable[0].focus();
        } catch {
            // ignore focus failures
        }
    } else {
        adlDialog.tabIndex = -1;

        try {
            adlDialog.focus();
        } catch {
            // ignore focus failures
        }
    }
}

function setADLDialogBackgroundInert(enable) {
    if(enable) {
        adlDialogInertStates = [];

        const children = document.body.children;

        for(let i = 0; i < children.length; i++) {
            const child = children[i];

            if(child == adlDialogHost) {
                continue;
            }

            if(child.classList && (child.classList.contains("adl-toast-holder") || child.classList.contains("adl-menu"))) {
                continue;
            }

            if(child.tagName == "SCRIPT" || child.tagName == "STYLE" || child.tagName == "LINK") {
                continue;
            }

            adlDialogInertStates.push({
                element: child,
                inert: child.inert
            });

            child.inert = true;
        }
    } else {
        for(let i = 0; i < adlDialogInertStates.length; i++) {
            adlDialogInertStates[i].element.inert = adlDialogInertStates[i].inert;
        }

        adlDialogInertStates = [];
    }
}

function onADLDialogKeyDown(e) {
    if(!adlDialogIsOpen || !adlDialog) {
        return;
    }

    if(e.key == "Escape") {
        const openMenus = document.querySelectorAll(".adl-menu");

        if(openMenus.length > 0) {
            closeAllPopupMenus();
            e.preventDefault();
            return;
        }

        e.preventDefault();
        dismissDialogWindow();
        return;
    }

    if(!adlDialog.isModalDialog || e.key != "Tab") {
        return;
    }

    const focusable = getADLDialogFocusableElements();

    if(focusable.length == 0) {
        e.preventDefault();

        try {
            adlDialog.focus();
        } catch {
            // ignore focus failures
        }

        return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;

    if(e.shiftKey && (active == first || !adlDialog.contains(active))) {
        e.preventDefault();
        last.focus();
    } else if(!e.shiftKey && (active == last || !adlDialog.contains(active))) {
        e.preventDefault();
        first.focus();
    }
}

function createADLDialogHost() {
    adlDialogHost = createClassedElement("div", "adl-overlay-host");
    adlDialogScrim = createClassedElement("div", "adl-overlay-scrim");
    adlDialog = createClassedElement("div", "adl adl-dialog adlPadZone");

    adlDialog.tabIndex = -1;
    adlDialog.setAttribute("role", "dialog");

    adlDialogHost.appendChild(adlDialogScrim);
    adlDialogHost.appendChild(adlDialog);

    adlDialogHost.onclick = function(e) {
        if(!adlDialogIsOpen) {
            return;
        }

        if(adlDialog.isModalDialog && adlDialogCanDismiss && (e.target == adlDialogHost || e.target == adlDialogScrim)) {
            dismissDialogWindow();
        }
    };

    document.body.appendChild(adlDialogHost);
}

export function showDialog(options) {

    if(currentADLDialog) {
        pendingDialogs.push(options);
        return;
    }

    if(!adlIsInit) {
        initADL();
    }

    let canDismiss = false;
    let showGenericCancelButton = false;
    let gridRows = "";

    currentDialogInput = null;
    currentDialogSlider = null;
    currentDialogProgress = null;

    if(!options.buttons || options.buttons.length == 0) {
        if(!options.progress) {
            canDismiss = true;

            if(!options.flyout && !options.holder) {
                showGenericCancelButton = true;
            }
        }
    }

    if(!adlDialogHost && !options.holder) {
        createADLDialogHost();
    }

    let dialogTarget = adlDialog;

    if(options.holder) {
        dialogTarget = options.holder;
        dialogTarget.classList.add("adl-embedded-dialog");
        dialogTarget.classList.add("adl");
    } else {
        adlDialog.className = "adl adl-dialog adlPadZone";
    }
    

    dialogTarget.innerHTML = "";

    const isFlyout = !!(options.flyout && options.flyout.position);
    const isPopup = !isFlyout && !options.holder;

    const gridInner = createClassedElement("div", "adl-dialog-inner");
    dialogTarget.appendChild(gridInner);

    const contentBody = isPopup ? createClassedElement("div", "adl-dialog-body") : gridInner;

    if(options.title) {
        gridRows += " auto";
        gridInner.appendChild(createClassedElement("div", "adl-dialog-title", options.title));
    }

    if(options.message || options.icon) {
        
        gridRows += " auto";

        const iconMessageLine = createClassedElement("div", "adl-dialog-icon-message-line");
        let messageLineCols = "";

        if(options.icon) {
            const icon = createClassedElement("div", "adl-dialog-icon");
            const glyph = getItemIcon(options.icon, options.iconColor);

            if(options.iconWeight) {
                glyph.style.fontWeight = options.iconWeight;
            }

            icon.appendChild(glyph);
            iconMessageLine.appendChild(icon);

            messageLineCols += " auto";
        }

        if(options.message) {
            messageLineCols += " 1fr";
            iconMessageLine.appendChild(createClassedElement("div", "adl-dialog-message", options.message));
        }

        iconMessageLine.style.gridTemplateColumns = messageLineCols.trim();

        contentBody.appendChild(iconMessageLine);
    }

    if(options.input) {
        gridRows += " auto";

        let inEle = null;

        if(options.input.multiline) {
            inEle = createClassedElement("textarea", "adl adl-dialog-input");
        } else {
            inEle = createClassedElement("input", "adl adl-dialog-input");

            if(options.input.password) {
                inEle.type = "password";
            } else {
                inEle.type = "text";
            }
        }

        inEle.value = options.input.value || "";

        if(options.input.placeholder) {
            inEle.placeholder = options.input.placeholder;
        }

        inEle.oninput = function() {
            currentDialogInput = inEle.value;
        };

        contentBody.appendChild(inEle);
    }

    if(options.list && options.list.length > 0) {
        gridRows += " 1fr";

        const listHolder = createClassedElement("div", "adl-dialog-list-holder");

        for(let i = 0; i < options.list.length; i++) {
            const item = options.list[i];
            const ele = createListOption(item);

            if(ele) {
                listHolder.appendChild(ele);
            }
        }

        contentBody.appendChild(listHolder);
    }

    if(options.slider) {
        currentDialogSlider = createClassedElement("input", "adl adl-dialog-slider");
        currentDialogSlider.type = "range";

        currentDialogSlider.min = options.slider.min || 0;
        currentDialogSlider.max = options.slider.max || 100;
        currentDialogSlider.value = options.slider.value || 0;

        contentBody.appendChild(currentDialogSlider);

        const sliderStatus = createClassedElement("div", "adl-dialog-slider-status");
        sliderStatus.innerHTML = options.slider.status || options.slider.value || "0";
        contentBody.appendChild(sliderStatus);

        if(options.slider.onChange) {
            currentDialogSlider.oninput = function() {
                options.slider.onChange(currentDialogSlider.value, function(val) {
                    sliderStatus.innerHTML = val;
                });
            };
        }
        
    }

    if(options.progress) {

        currentDialogProgress = createClassedElement("progress", "adl adl-dialog-progress");

        if(options.progress.indeterminate) {
            currentDialogProgress.indeterminate = true;
        } else {
            currentDialogProgress.indeterminate = false;
            currentDialogProgress.value = options.progress.percent || 0;
            currentDialogProgress.max = 100;
        }
        
        contentBody.appendChild(currentDialogProgress);
    }

    if(options.customElement) {
        if(options.flyout) {
            gridRows += " 1fr";
        } else {
            gridRows += " auto";
        }
        
        contentBody.appendChild(options.customElement);
    }

    if(isPopup && contentBody.children.length > 0) {
        gridInner.appendChild(contentBody);
    }
    
    if(showGenericCancelButton) {
        if(!options.buttons) {
            options.buttons = [];
        }

        options.buttons.push({
            text: "Dismiss"
        });
    }

    if(options.flyout && !options.list && !options.customElement) {
        gridInner.appendChild(createClassedElement("div", "adl-dialog-flyout-spacer"));
        gridRows += " 1fr";
    }

    let addedButtons = 0;

    if(options.buttons && options.buttons.length > 0) {

        

        gridRows += " auto";



        const buttonArea = createClassedElement("div", "adl-dialog-buttons");

        for(let i = 0; i < options.buttons.length; i++) {
            const button = options.buttons[i];
            const btn = createDialogButton(button);

            if(btn) {
                buttonArea.appendChild(btn);
                addedButtons++;
            }
        }

        gridInner.appendChild(buttonArea);
    }

    if(isFlyout) {
        dialogTarget.classList.add("dialogFlyout" + options.flyout.position);
    } else if(!options.holder) {
        dialogTarget.classList.add("dialogPopup");
    }

    if(!isPopup) {
        gridInner.style.gridTemplateRows = gridRows.trim();
    }

    if(options.backgroundColor) {
        setElementBgFg(dialogTarget, options.backgroundColor);
    } else {
        dialogTarget.style.backgroundColor = null;
        dialogTarget.style.color = null;
    }

    if(dialogTarget == adlDialog) {
        adlDialog.isModalDialog = addedButtons > 0;
        adlDialogCanDismiss = canDismiss;
        adlDialogIsOpen = true;

        adlDialogHost.className = "adl-overlay-host";

        if(adlDialog.isModalDialog) {
            adlDialogHost.classList.add("adl-overlay-host-modal");
        } else if(options.flyout) {
            adlDialogHost.classList.add("adl-overlay-host-flyout");
        } else {
            adlDialogHost.classList.add("adl-overlay-host-floating");
        }

        adlDialog.setAttribute("role", "dialog");
        adlDialog.setAttribute("aria-modal", adlDialog.isModalDialog ? "true" : "false");

        if(options.title) {
            const titleElement = adlDialog.querySelector(".adl-dialog-title");

            if(titleElement) {
                titleElement.id = "adl-dialog-title";
                adlDialog.setAttribute("aria-labelledby", "adl-dialog-title");
                adlDialog.removeAttribute("aria-label");
            } else {
                adlDialog.removeAttribute("aria-labelledby");
                adlDialog.setAttribute("aria-label", options.title);
            }
        } else {
            adlDialog.removeAttribute("aria-labelledby");
            adlDialog.setAttribute("aria-label", "Dialog");
        }

        adlDialogHost.style.display = "flex";
        document.body.classList.add("adl-dialog-open");
        currentADLDialog = options;

        if(adlDialog.isModalDialog) {
            adlDialogSavedFocus = document.activeElement;

            closeAllPopupMenus();
            setADLDialogBackgroundInert(true);

            adlDialogSavedBodyOverflow = document.body.style.overflow;
            document.body.style.overflow = "hidden";

            setTimeout(function() {
                focusADLDialog();
            }, 0);
        } else {
            setADLDialogBackgroundInert(false);
            adlDialogSavedBodyOverflow = null;
            adlDialogSavedFocus = null;
        }
    }
    
}

function setElementBgFg(element, bg) {
    element.style.backgroundColor = bg;

    const bgDark = isHexColorDark(bg);

    if(bgDark) {
        element.style.color = "#ffffff";
    } else {
        element.style.color = "#000000";
    }
}

function createDialogButton(options) {
    const button = createClassedElement("button", "adl adl-dialog-button adlGamepadSelectable", options.text, null, function() {
        
        dismissDialogWindow();
        
        if(options.func) {

            let val = undefined;

            if(options.inputResult) {
                val = currentDialogInput;
            }

            if(options.sliderResult) {
                val = currentDialogSlider.value;
            }

            options.func(val);
        }

        
    });

    if(options.color) {
        button.classList.add("coloredButton");
        setElementBgFg(button, options.color);
    }

    return button;

}

export function dismissDialogWindow(callback) {

    currentADLDialog = null;

    const wasOpen = adlDialogIsOpen;

    if(adlDialogIsOpen) {
        adlDialogIsOpen = false;

        if(adlDialog.isModalDialog) {
            setADLDialogBackgroundInert(false);

            if(adlDialogSavedBodyOverflow !== null) {
                document.body.style.overflow = adlDialogSavedBodyOverflow;
                adlDialogSavedBodyOverflow = null;
            }

            if(adlDialogSavedFocus && adlDialogSavedFocus.focus) {
                const focusTarget = adlDialogSavedFocus;

                adlDialogSavedFocus = null;

                try {
                    focusTarget.focus();
                } catch {
                    // element may no longer be attached
                }
            }
        }

        if(adlDialogHost) {
            adlDialogHost.style.display = "none";
        }

        document.body.classList.remove("adl-dialog-open");

        if(adlDialog) {
            adlDialog.innerHTML = "";
            adlDialog.className = "adl adl-dialog adlPadZone";
            adlDialog.isModalDialog = false;
            adlDialog.removeAttribute("aria-modal");
            adlDialog.removeAttribute("aria-labelledby");
            adlDialog.removeAttribute("aria-label");
        }

        adlDialogCanDismiss = false;
    }

    if(callback) {
        callback();
    }

    if(pendingDialogs.length > 0) {
        const dialog = pendingDialogs.shift();
        showDialog(dialog);
        return true;
    }

    return wasOpen;
}

/**
 * @deprecated
 */
export function getDistance(x1, y1, x2, y2) {
    console.warn("adl getDistance depreciated, use distBetweenPoints from common-helpers");
    return distBetweenPoints(x1, y1, x2, y2);
}

/**
 * @deprecated
 */
export function hexToColor(hex) {
    console.warn("adl hexToColor depreciated, use hexToRGB from common-helpers");

    const color = hexToRGB(hex);
    color.a = 255;
    return color;
}

export function isHexColorDark(hex) {
    const color = hexToRGB(hex);
    const colorValue = color.r + color.g + color.b;

    if (colorValue > 382) {
        return false;
    } else {
        return true;
    }
}

function hexToInvertedRGB(hex) {
    const color = hexToRGB(hex);

    color.r = 255 - color.r;
    color.g = 255 - color.g;
    color.b = 255 - color.b;

    if(color.r < 0) {
        color.r = 0;
    }

    if(color.g < 0) {
        color.g = 0;
    }

    if(color.b < 0) {
        color.b = 0;
    }

    return color;
}

/**
 * @depreciated
 */
function getScriptURL() {
    console.warn("adl getScriptURL depreciated");
    return null;
}

/**
 * @depreciated
 */
function addADLStyle() {
    console.warn("adl addADLStyle depreciated");
}

function initADL() {
    if(adlIsInit) {
        return;
    }

    window.addEventListener("pointerdown", onPointerDown, true);

    if(document.addEventListener) {
        document.addEventListener("keydown", onADLDialogKeyDown);
    }

    document.body.classList.add("adl");

    adlIsInit = true;

    const fontIcons = document.querySelectorAll(".adl-font-icon");

    for(let i = 0; i < fontIcons.length; i++) {
        const icn = fontIcons[i];

        const value = icn.innerHTML.trim();

        const glyph = cleanFontIcon(value);

        icn.innerHTML = glyph;
    }
}

function onPointerDown(e) {

    if(adlDialog && !adlDialog.isModalDialog && adlDialogIsOpen) {
        if(!isElementInsideDialog(e.target)) {
            e.preventDefault();
            e.stopPropagation();
            dismissDialogWindow(null);
            return;
        }
    }

    if(!isElementInsideAMenu(e.target)) {
        const openMenus = document.querySelectorAll(".adl-menu");

        if(openMenus.length > 0) {
            closeAllPopupMenus();
            e.preventDefault();
            e.stopPropagation();

            return;
        }
    }
}

export function closeAllPopupMenus() {

    let closed = false;

    const openMenus = document.querySelectorAll(".adl-menu");

    if(openMenus.length > 0) {
        for(let i = 0; i < openMenus.length; i++) {
            const menu = openMenus[i];
            menu.remove();
            closed = true;
        }
    }

    return closed;
}

function isElementInsideDialog(element) {

    if(element == adlDialog) {
        return true;
    }

    if(adlDialog) {
        return adlDialog.contains(element);
    }
    return false;
}

function isElementInsideAMenu(element) {

    if(element.classList.contains("adl-menu")) {
        return true;
    }

    if(element.parentElement) {
        return isElementInsideAMenu(element.parentElement);
    }

    return false;
}

export function getOverallThemeLight() {
    let overallThemeLight = true;

    if(forceTheme) {
        if(forceTheme == "dark") {
            overallThemeLight = false;
        }
    } else {
        if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
            overallThemeLight = false;
        }
    }

    return overallThemeLight;
}

export function gamepadXYCheck(direction,compareElement,useParent) {

    let nextElement = null;

    if(!useParent) {
        useParent = null;
    }

    const elements = getGamepadSelectableElements(useParent);

    if(elements.length == 0) {
        return nextElement;
    }

    if(!compareElement || elements.indexOf(compareElement) == -1) {
        compareElement = elements[0];
        return compareElement;
    }

    nextElement = elements[0];

    const checkBounds = compareElement.getBoundingClientRect();
    let closestElement = 999999;

    for(let i = 0; i < elements.length; i++) {
        const element = elements[i];

        if(element == compareElement) {
            continue;
        }

        const bounds = element.getBoundingClientRect();

        let doCheck = false;

        if(direction == "right") {
            if(bounds.left >= checkBounds.right - GP_HILIGHT_PADDING) {
                doCheck = true;
            }
        }

        if(direction == "left") {
            if(bounds.right <= checkBounds.left + GP_HILIGHT_PADDING) {
                doCheck = true;
            }
        }

        if(direction == "up") {
            if(bounds.bottom <= checkBounds.top + GP_HILIGHT_PADDING) {
                doCheck = true;
            }
        }

        if(direction == "down") {
            if(bounds.top >= checkBounds.bottom - GP_HILIGHT_PADDING) {
                doCheck = true;
            }
        }

        if(doCheck) {
            const dist = getDistance(checkBounds.left, checkBounds.top, bounds.left, bounds.top);

            if(dist < closestElement) {
                nextElement = element;
                closestElement = dist;
            }
        }
    }

    return nextElement;
}

function isDialogShowing() {
    return adlDialogIsOpen;
}

function getGamepadSelectableElements(useParent) {

    let checkEle = document;

    if(!useParent) {
        useParent = null;
    }

    if(isDialogShowing()) {
        checkEle = adlDialog;
    }

    if(useParent) {
        checkEle = useParent;
    }

    const allEles = checkEle.querySelectorAll(".adlGamepadSelectable");
    const selectableEles = [];

    for(let i = 0; i < allEles.length; i++) {
        const element = allEles[i];

        let visible = true;
        let parent = element;

        while(parent && visible) {
            if(parent.style.display == "none") {
                visible = false;
            }

            parent = parent.parentElement;
        }

        if(visible) {
            selectableEles.push(element);
        }
    }

    return selectableEles;
}

export function isThisAnImage(url) {

    const imageURL = url.toLowerCase();

    if(
        imageURL.indexOf(".png") == -1 && 
        imageURL.indexOf(".jpg") == -1 && 
        imageURL.indexOf(".gif") == -1 &&
        imageURL.indexOf(".jpeg") == -1 &&
        imageURL.indexOf(".bmp") == -1 &&
        imageURL.indexOf(".tiff") == -1 &&
        imageURL.indexOf(".webp") == -1 && 
        imageURL.indexOf(".svg") == -1 && 
        imageURL.indexOf("data:image") == -1 && 
        imageURL.indexOf("gettoken.php") == -1 && 
        imageURL.indexOf("getavatar.php") == -1 && 
        imageURL.indexOf("geticon.php") == -1
    ) {
        return false;
    }

    return true;
}

export function canElementBeGamepadSelected(element) {
    if(element) {
        const elements = getGamepadSelectableElements();

        if(elements.length > 0) {
            if(elements.indexOf(element) > -1) {
                return true;
            }
        }
    }
        
    return false;
}

function hexToOffset(hex, offset) {
    const color = hexToRGB(hex);

    color.r += offset;
    color.g += offset;
    color.b += offset;

    if (offset > 0) {
        if (color.r > 255) {
            color.r = 255;
        }

        if (color.g > 255) {
            color.g = 255;
        }

        if (color.b > 255) {
            color.b = 255;
        }
    } else {
        if (color.r < 0) {
            color.r = 0;
        }

        if (color.g < 0) {
            color.g = 0;
        }

        if (color.b < 0) {
            color.b = 0;
        }
    }

    return color;
}

export function normalizeBlend(color, amt) {
    return parseInt(color) + Math.floor((255 - parseInt(color)) * amt);
}

export function normalizeOffset(color, offset) {
    let ret = parseInt(color) + offset;

    if(ret > 255) {
        ret = 255;
    }

    if(ret < 0) {
        ret = 0;
    }

    return ret;
}

export function weighColors(c1, c2, w1, w2) {
    let raw = ((w1 * c1) + (w2 * c2)) / (w1 + w2);

    if(raw > 255) {
        return 255;
    }

    return raw;
}

export function getTheme() {
    return adlTheme;
}

export function inputBox(options) {
    if(!adlIsInit) {
        initADL();
    }

    showDialog({
        title: options.title,
        message: options.message,
        input: {
            multiline: options.multiline,
            password: options.password,
            placeholder: options.placeholder,
            value: options.value
        },
        buttons: [
            {
                text: "Cancel"
            },
            {
                text: "Ok",
                func: options.func,
                inputResult: true,
                color: adlTheme
            }
        ]
    });
}

export function popupMenu(options, x, y) {
    if(!adlIsInit) {
        initADL();
    }

    spawnMenu(options, x, y);
}

export function showToast(options) {

    if(!options) {
        return;
    }

    if(!adlIsInit) {
        initADL();
    }

    let timeout = 3000;

    if(options.seconds) {
        timeout = options.seconds * 1000;
    }

    if(!toastHolder) {
        toastHolder = createClassedElement("div", "adl-toast-holder");
        document.body.appendChild(toastHolder);
    }

    let gridCols = "";

    const toast = createClassedElement("div", "adl-toast");

    if(options.icon) {
        const icon = createClassedElement("div", "adl-toast-icon");
        const glyph = getItemIcon(options.icon, options.iconColor);
        icon.appendChild(glyph);
        toast.appendChild(icon);
        gridCols += " auto";
    }

    if(options.message) {
        const message = createClassedElement("div", "adl-toast-message", options.message);
        toast.appendChild(message);
        gridCols += " 1fr";
    }

    if(options.background) {
        setElementBgFg(toast, options.background);
    }

    if(options.action) {
        const toastAction = createClassedElement("div", "adl-toast-action", options.action.text, options.action.color, function() {
            if(options.action.func) {
                toastHolder.removeChild(toast);
                options.action.func();
            }
            
        });

        toast.appendChild(toastAction);

        gridCols += " auto";
    }

    if(!options.action || !options.action.func) {
        toast.onclick = function() {
            toastHolder.removeChild(toast);
        };
    }

    toast.style.gridTemplateColumns = gridCols.trim();

    toastHolder.appendChild(toast);

    setTimeout(() => {
        try {
            toastHolder.removeChild(toast);
        } catch(ex) {
            console.warn("ADL Toast already removed", ex);
        }
        
    }, timeout);
}

export function showProgress(options) {
    if(!adlIsInit) {
        initADL();
    }

    showDialog({
        title: options.title || null,
        progress: {
            indeterminate: options.indeterminate || false,
            progress: options.percent || 0
        }
    });
}

export function updateProgress(options) {

    if(!adlDialog) {
        return;
    }

    if(!adlIsInit) {
        initADL();
    }

    if(options.title) {
        const title = adlDialog.querySelector(".adl-dialog-title");

        if(title) {
            title.textContent = options.title;
        }
    }

    if(currentDialogProgress) {
        if(options.indeterminate) {
            currentDialogProgress.indeterminate = true;
        } else {
            if(options.percent != undefined) {
                currentDialogProgress.value = options.percent;
            }
        }
    }
}

export function dismissProgress() {
    dismissDialogWindow(null);
}

export function setLowQualityMode(mode) {
    if(!adlIsInit) {
        initADL();
    }

    if(mode) {
        document.body.classList.add("adlLowQ");
    } else {
        document.body.classList.remove("adlLowQ");
    }
}

export function getInsets() {
    const top = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--sait").replace("px",""));
    const right = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--sair").replace("px",""));
    const bottom = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--saib").replace("px",""));
    const left = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--sail").replace("px",""));

    return {
        top: top,
        right: right,
        bottom: bottom,
        left: left
    };
}

export function notifyBackPress() {
    if(isDialogShowing()) {
        if(!currentADLDialog.buttons || currentADLDialog.buttons.length < 2) {
            dismissDialogWindow(null);
            return true;
        }

        if(currentADLDialog.buttons && currentADLDialog.buttons.length >= 2) {
            // block back, dont dismiss
            return true;
        }
            
        if(currentADLDialog.input) {
            dismissDialogWindow(null);
            return true;
        }
    }

    // finally, check for popup menus
    return dismissPopupMenus();
}

function dismissPopupMenus() {
    console.log("DISMISS POPUP MENUS ADL");
}

function getItemIcon(icon, color = null) {
    const adlIcon = createClassedElement("div", "adl-icon");

    if(isThisAnImage(icon)) {
        adlIcon.classList.add("adl-image-icon");
        adlIcon.style.backgroundImage = `url(${icon})`;
    } else {
        adlIcon.innerHTML = cleanFontIcon(icon);
        if(emojiRegex.test(icon)) {
            adlIcon.classList.add("adl-emoji-icon");
        } else {
            adlIcon.classList.add("adl-font-icon");
        }
    }

    if(color) {
        adlIcon.style.color = color;
    }

    return adlIcon;
}

function cleanFontIcon(icon) {
    icon = icon.replace("fluent.", "");
    icon = icon.replace("fluent2.", "");
    icon = icon.replace("matnew.", "");
    icon = icon.replace("winicon.", "");
    icon = icon.replace("material.", "");

    if(icon.indexOf("&#x") == 0) {
        return icon;
    }

    const iconId = icons[icon];

    if(!iconId || isNaN(iconId)) {
        return icon;
    }

    const hex = decimalToHex(iconId);

    icon = "&#x" + hex + ";";

    return icon;
}

function iconNameToHex(iconName) {
    const iconId = icons[iconName];
    const hex = decimalToHex(iconId);
    const icon = "&#x" + hex + ";";

    return icon;
}

function decimalToHex(d) {
    let hex = Number(d).toString(16);
    hex = "000000".substr(0, 6 - hex.length) + hex;
    return hex;
}

function spawnCustomPopup(customPopup, x, y) {
    if(!customPopup) {
        return;
    }

    const element = createClassedElement("div", "adl-menu adlPadZone");
    element.appendChild(customPopup);

    document.body.appendChild(element);

    const rect = element.getBoundingClientRect();

    const w = rect.width;
    const h = rect.height;

    if(x + w > window.innerWidth) {
        x = window.innerWidth - w;
    }

    if(y + h > window.innerHeight) {
        y = window.innerHeight - h;
    }

    element.style.left = x + "px";
    element.style.top = y + "px";

    if(customPopup.onPopup) {
        try {
            customPopup.onPopup();
        } catch(ex) {
            console.warn("Error in custom popup onPopup()", ex);
        }
    }

    if(!customPopup.closePopup) {
        customPopup.closePopup = function() {
            element.innerHTML = "";
            closeAllPopupMenus();
        };
    }

    return element;
}

function spawnMenu(menu, x, y) {

    if(!menu || !menu.items || menu.items.length == 0) {
        return;
    }

    const element = createClassedElement("div", "adl-menu adlPadZone");

    // A pointer-up popup can become the target of the same click's contextmenu.
    element.addEventListener("contextmenu", function(e) {
        e.preventDefault();
    });

    if(menu.title) {
        element.appendChild(createClassedElement("div", "adl-menu-title", menu.title, menu.titleColor));
    }

    let added = 0;

    for(let i = 0; i < menu.items.length; i++) {
        const opt = menu.items[i];
        const optEle = createMenuItem(opt, menu);

        if(optEle) {
            element.appendChild(optEle);
            added++;
        }
    }

    if(added < 1) {
        return;
    }

    document.body.appendChild(element);

    const rect = element.getBoundingClientRect();

    const w = rect.width;
    const h = rect.height;

    if(x + w > window.innerWidth) {
        x = window.innerWidth - w;
    }

    if(y + h > window.innerHeight) {
        y = window.innerHeight - h;
    }

    element.style.left = x + "px";
    element.style.top = y + "px";

    return element;
}

function createMenuIconRow(item) {

    if(!item.options || item.options.length == 0) {
        return null;
    }

    const element = createClassedElement("div", "adl-menu-icon-row");

    let gridCols = "";

    for(let i = 0; i < item.options.length; i++) {
        const opt = item.options[i];
        const optEle = createMenuIconRowItem(opt);

        if(optEle) {
            element.appendChild(optEle);
            gridCols += "1fr ";
        }
    }

    element.style.gridTemplateColumns = gridCols;

    return element;
}

function createMenuIconRowItem(item) {
    if(!item) {
        return null;
    }

    const element = createClassedElement("div", "adl-menu-icon-row-item", null, null, function() {
        closeAllPopupMenus();

        if(item.func) {
            item.func();
        }
    });

    if(item.icon) {
        const icon = createClassedElement("div", "adl-menu-icon-row-item-icon");
        const glyph = getItemIcon(item.icon, item.iconColor);
        icon.appendChild(glyph);
        element.appendChild(icon);
    }

    return element;
}

function createMenuItem(item, menu) {

    if(item.type) {
        if(item.type == "iconRow") {
            return createMenuIconRow(item);
        }

        if(item.type == "seperator" || item.type == "separator") {
            return createClassedElement("div", "adl-menu-separator");
        }
    }

    if(item.special && (item.special == "seperator" || item.special == "separator")) {
        return createClassedElement("div", "adl-menu-separator");
    }

    const element = createClassedElement("div", "adl-menu-item adlGamepadSelectable", null, null, function(e) {
        
        if(item.menu) {

            if(menu.currentSubmenu) {
                menu.currentSubmenu.remove();
            }

            const x = e.clientX;
            const y = e.clientY;

            menu.currentSubmenu = spawnMenu(item.menu, x, y);

            return;
        }
        
        closeAllPopupMenus();

        if(item.func) {
            item.func();
        }
    });

    if(item.icon) {
        const icon = createClassedElement("div", "adl-menu-item-icon");
        const glyph = getItemIcon(item.icon, item.iconColor);
        icon.appendChild(glyph);
        element.appendChild(icon);
    }

    if(item.title) {
        const title = createClassedElement("div", "adl-menu-item-title", item.title, item.color);
        element.appendChild(title);
    }

    if(item.menu) {
        const ind = createClassedElement("div", "adl-menu-item-menu-ind", iconNameToHex("ic_fluent_chevron_right_20_regular"));
        element.appendChild(ind);

        element.onpointerenter = function(e) {
            if(menu.currentSubmenu) {
                menu.currentSubmenu.remove();
            }

            const boundingBox = element.getBoundingClientRect();

            const x = boundingBox.right + 4;
            const y = e.clientY;

            menu.currentSubmenu = spawnMenu(item.menu, x, y);
        };
    } else {
        if(item.accelerator) {
            const accelerator = createClassedElement("div", "adl-menu-item-accelerator", item.accelerator);
            element.appendChild(accelerator);
        }

        element.onpointerenter = function() {
            if(menu.currentSubmenu) {
                menu.currentSubmenu.remove();
            }
        };
    }

    return element;
}

function createListOption(item) {

    if(!item) {
        return null;
    }

    if(item.special) {
        if(item.special == "separator" || item.special == "seperator") {
            return createClassedElement("div", "adl-list-seperator");
        }
    }

    const element = createClassedElement("div", "adl-list-item adlGamepadSelectable");

    if(item.icon || item.title) {
        let topRowClass = "adl-list-top-row-single";

        if(item.icon && item.title) {
            topRowClass = "adl-list-top-row-double";
        }

        const topRow = createClassedElement("div", topRowClass);

        if(item.icon) {
            const icon = createClassedElement("div", "adl-list-item-icon");
            const glyph = getItemIcon(item.icon, item.iconColor);
            icon.appendChild(glyph);
            topRow.appendChild(icon);
        }

        if(item.title) {
            topRow.appendChild(createClassedElement("div", "adl-list-item-title", item.title, item.titleColor));
        }

        element.appendChild(topRow);
    }

    if(item.description) {
        element.appendChild(createClassedElement("div", "adl-list-item-description", item.description));
    }

    if(item.status) {
        element.appendChild(createClassedElement("div", "adl-list-item-status", item.status, item.statusColor));
    }

    if(item.progress) {
        const progress = createClassedElement("progress", "adl");
        progress.value = item.progress || 0;
        progress.max = 100;
        element.appendChild(progress);
    }

    if(item.overflow && item.overflow.length > 0) {
        for(let i = 0; i < item.overflow.length; i++) {
            const overflowItem = item.overflow[i];
            element.appendChild(createListOverflowItem(overflowItem));
        }
    }

    element.onclick = function() {
        dismissDialogWindow();

        if(item.func) {
            item.func();
        }
    };

    return element;
}

function createListOverflowItem(item) {
    const element = createClassedElement("div", "adl-list-overflow-item");

    let overflowColumns = "";

    if(item.pre) {
        overflowColumns += " auto";
        element.appendChild(createClassedElement("div", "adl-list-overflow-item-pre", item.pre, item.color));
    }

    if(item.icon) {
        overflowColumns += " auto";

        const icon = createClassedElement("div", "adl-list-overflow-item-icon");
        const glyph = getItemIcon(item.icon, item.iconColor);

        if(item.iconWeight) {
            glyph.style.fontWeight = item.iconWeight;
        }

        icon.appendChild(glyph);
        element.appendChild(icon);
    }

    if(item.post) {
        overflowColumns += " auto";
        element.appendChild(createClassedElement("div", "adl-list-overflow-item-pre", item.post, item.color));
    }

    element.appendChild(createClassedElement("div"));
    overflowColumns += " 1fr";

    element.style.gridTemplateColumns = overflowColumns;

    return element;
}

export function isDialogOpen() {
    if(currentADLDialog) {
        return true;
    }

    return false;
}

function getIconNames() {
    return icons;
}

export default {
    COMMON_FLUENT_ICONS,
    addIonicons,
    setTheme,
    addToolbar,
    addAppShell,
    addSidebar,
    addTabs,
    getPlatform,
    isWcoActive,
    getAdlStyle,
    setPlatformOverride,
    pickColor,
    getADLVersion,
    getIoniconVersion,
    showDialog,
    showAlert,
    showAlertWithTitle,
    showChoice,
    isHexColorDark,
    hexToColor,
    hexToInvertedRGB,
    getScriptURL,
    addADLStyle,
    initADL,
    getOverallThemeLight,
    gamepadXYCheck,
    canElementBeGamepadSelected,
    getDistance,
    hexToOffset,
    rgbToHex,
    normalizeBlend,
    normalizeOffset,
    weighColors,
    getTheme,
    inputBox,
    showList,
    popupMenu,
    showToast,
    dismissDialogWindow,
    showProgress,
    updateProgress,
    dismissProgress,
    setLowQualityMode,
    getInsets,
    showVRMenu,
    createCanvasMenu,
    notifyBackPress,
    isThisAnImage,
    closeAllPopupMenus,
    isDialogOpen,
    getIconNames,
    iconNameToHex
};