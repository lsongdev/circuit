import { test, expect } from "./fixtures";

test("Edit > Undo from the menu bar", async ({ sim }) => {
    await sim.draw("r", 96, 96, 192, 96);
    await sim.menu("Edit", "Undo");
    expect(await sim.elements()).toHaveLength(0);
});

test.describe("with a circuit loaded", () => {
    test.use({ circuit: "$ 1 5.0E-6 10 50 5.0\nr 256 176 256 304 0 100.0\nw 256 304 256 336 1\n" });

    test("starts with the circuit's elements", async ({ sim }) => {
        expect((await sim.elements()).map(e => e.type)).toEqual(["ResistorElm", "WireElm"]);
    });

    test("right-click opens the element's context menu", async ({ sim, page }) => {
        await sim.click(256, 240, { button: "right" });
        await expect(page.getByText("Edit...", { exact: false }).first()).toBeVisible();
    });
});

const searchFocused = (page: import("@playwright/test").Page) =>
    page.locator(".componentSearchInput").evaluate(el => document.activeElement === el);

test("double-tapping Shift focuses the top search", async ({ sim, page }) => {
    await page.keyboard.press("Shift");
    await page.keyboard.press("Shift");
    expect(await searchFocused(page)).toBe(true);
});

test("slash focuses the only search UI and finds components", async ({ sim: _sim, page }) => {
    await page.keyboard.press("/");
    const search = page.locator(".componentSearchInput");
    await expect(search).toBeFocused();
    await search.fill("resistor");
    await expect(page.locator(".componentSearchList .componentSearchItem").filter({ hasText: /resistor/i }).first()).toBeVisible();
    await expect(page.locator(".command-palette, .mainToolbar [title='Find Component/Command...']")).toHaveCount(0);
});

test("a Shift shortcut followed quickly by Shift doesn't focus search", async ({ sim, page }) => {
    await page.keyboard.press("Shift+W");
    await page.keyboard.press("Shift");
    expect(await searchFocused(page)).toBe(false);
});

test("two Shift shortcuts in quick succession don't focus search", async ({ sim, page }) => {
    await page.keyboard.press("Shift+W");
    await page.keyboard.press("Shift+V");
    expect(await searchFocused(page)).toBe(false);
});

test("a shift-drag followed quickly by Shift doesn't focus search", async ({ sim, page }) => {
    await page.keyboard.down("Shift");
    await sim.drag(96, 96, 192, 96);
    await page.keyboard.up("Shift");
    await page.keyboard.press("Shift");
    expect(await searchFocused(page)).toBe(false);
});

test("a click between two Shift taps means they don't focus search", async ({ sim, page }) => {
    await page.keyboard.press("Shift");
    await sim.click(96, 96);
    await page.keyboard.press("Shift");
    expect(await searchFocused(page)).toBe(false);
});

test.describe("picking a tool in the touch layout", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

    test("category icons are visible and the Menu button keeps its position and size", async ({ sim: _sim, page }) => {
        const trigger = page.locator(".toptriggerlabel");
        const frame = () => trigger.evaluate(el => {
            const css = getComputedStyle(el);
            return [css.width, css.height, css.backgroundColor, css.boxShadow, css.borderRadius, css.paddingRight];
        });
        const before = await trigger.boundingBox();
        const beforeFrame = await frame();
        await trigger.tap();
        expect(await trigger.boundingBox()).toEqual(before);
        expect(await frame()).toEqual(beforeFrame);
        const glyphs = page.locator(".gwt-MenuBar-horizontal td.gwt-MenuItem > .topMenuIcon:visible");
        await expect(glyphs).toHaveCount(7);
        expect(await glyphs.evaluateAll(icons => icons.every(icon => getComputedStyle(icon, "::before").content.startsWith('"')))).toBe(true);
        await trigger.tap();
        expect(await trigger.boundingBox()).toEqual(before);
        expect(await frame()).toEqual(beforeFrame);
    });

    test("aligns both menu levels to the left", async ({ sim: _sim, page }) => {
        await page.locator(".toptriggerlabel").tap();
        const file = page.locator(".gwt-MenuBar-horizontal td.gwt-MenuItem").filter({ hasText: /^File/ });
        await expect(file).toBeVisible();
        await expect(file).toHaveCSS("text-align", "left");
        await file.tap();
        const dropdown = file.locator(":scope > .menuDropdown");
        await expect(dropdown).toBeVisible();
        await expect(dropdown).toHaveCSS("text-align", "left");
        await expect(page.locator("input.toptrigger")).toBeChecked();
    });

    test("aligns labels with icons, checkmarks and no icons to the category column", async ({ sim: _sim, page }) => {
        const categories = page.locator(".gwt-MenuBar-horizontal td.gwt-MenuItem");
        const trigger = page.locator(".toptriggerlabel");
        const labelX = (item: import("@playwright/test").Locator) => item.evaluate(node => {
            const label = Array.from(node.childNodes).find(n => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
            if (!label) throw new Error("Menu label not found");
            const range = document.createRange();
            range.selectNodeContents(label);
            return range.getBoundingClientRect().left;
        });
        for (const name of ["File", "Tools", "Scopes", "Options"]) {
            await trigger.tap();
            const category = categories.filter({ hasText: new RegExp(`^${name}`) });
            const x = await labelX(category);
            await category.tap();
            const row = category.locator(":scope > .menuDropdown > .menuItem").first();
            await expect(row).toBeVisible();
            expect(await labelX(row)).toBeCloseTo(x, 0);
            await trigger.tap();
        }
    });

    test("uses the same row height for categories and Edit commands", async ({ sim: _sim, page }) => {
        await page.locator(".toptriggerlabel").tap();
        const categories = page.locator(".gwt-MenuBar-horizontal td.gwt-MenuItem");
        const heights = (items: import("@playwright/test").Locator) =>
            items.evaluateAll(rows => rows.map(row => row.getBoundingClientRect().height));
        expect(new Set(await heights(categories))).toEqual(new Set([36]));
        const edit = categories.filter({ hasText: /^Edit/ });
        await edit.tap();
        expect(new Set(await heights(edit.locator(":scope > .menuDropdown > .menuItem")))).toEqual(new Set([36]));
    });

    test("starts Edit's first command at the same height as File", async ({ sim: _sim, page }) => {
        await page.locator(".toptriggerlabel").tap();
        const categories = page.locator(".gwt-MenuBar-horizontal td.gwt-MenuItem");
        const labelY = (item: import("@playwright/test").Locator) => item.evaluate(node => {
            const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
            for (let text = walker.nextNode(); text; text = walker.nextNode()) {
                if (!text.textContent?.trim()) continue;
                const range = document.createRange();
                range.selectNodeContents(text);
                return range.getBoundingClientRect().top;
            }
            throw new Error("Menu label not found");
        });
        const fileY = await labelY(categories.filter({ hasText: /^File/ }));
        const edit = categories.filter({ hasText: /^Edit/ });
        await edit.tap();
        const undo = edit.locator(":scope > .menuDropdown > .menuItem").first();
        await expect(undo).toBeVisible();
        expect(await labelY(undo)).toBeCloseTo(fileY, 0);
    });

    for (const name of ["Scopes", "Tools"]) {
        test(`${name} hides the category list while open`, async ({ sim: _sim, page }) => {
            await page.locator(".toptriggerlabel").tap();
            const categories = page.locator(".gwt-MenuBar-horizontal td.gwt-MenuItem");
            const current = categories.filter({ hasText: new RegExp(`^${name}`) });
            const file = categories.filter({ hasText: /^File/ });
            await expect(file).toBeVisible();
            await current.tap();
            const submenu = current.locator(":scope > .menuDropdown");
            await expect(submenu).toBeVisible();
            await expect(file).toBeHidden();
            await expect(page.locator(".gwt-MenuBar-horizontal td.gwt-MenuItem:visible")).toHaveCount(1);
            await page.locator(".toptriggerlabel").tap();
            await expect(submenu).toBeHidden();
            await page.locator(".toptriggerlabel").tap();
            await expect(file).toBeVisible();
        });
    }

    test("closes the menu and the sidebar, leaving the canvas free", async ({ sim, page }) => {
        // what a user has open when they pick an element: the sidebar and the hamburger menu list
        // (sidebar first: the open menu bar covers the top of the screen)
        await page.locator(".triggerLabel").click();
        await page.locator(".toptriggerlabel").click();
        await expect(page.locator("input.toptrigger")).toBeChecked();
        await expect(page.locator("input.trigger")).toBeChecked();

        await sim.menu("Draw", "Add Resistor");

        await expect(page.locator("input.toptrigger")).not.toBeChecked();
        await expect(page.locator("input.trigger")).not.toBeChecked();
        await expect(page.locator(".gwt-MenuBar-horizontal > table")).toBeHidden();
        expect(await page.locator(".menuDropdown:visible").count()).toBe(0);

        // and the picked element can still be placed
        await sim.drag(96, 96, 192, 96);
        expect((await sim.elements()).map(e => e.type)).toEqual(["ResistorElm"]);
    });
});

test("picking a tool leaves the desktop sidebar alone", async ({ sim, page }) => {
    await sim.menu("Draw", "Add Resistor");
    expect(await page.locator(".menuDropdown:visible").count()).toBe(0);
    const width = await page.locator(".verticalPanel").evaluate(el => el.getBoundingClientRect().width);
    expect(width).toBeGreaterThan(100);
});

test.describe("phone menu commands", () => {
    test.use({ viewport: { width: 393, height: 695 }, isMobile: true, hasTouch: true });

    test("opening a category keeps Menu open but choosing an example closes it", async ({ sim, page }) => {
        const menu = page.locator(".gwt-MenuBar-horizontal");
        const toggle = page.locator("input.toptrigger");
        await page.locator(".toptriggerlabel").tap();
        const examples = menu.locator("td.gwt-MenuItem").filter({ hasText: /^Examples/ });
        await examples.tap();
        await expect(toggle).toBeChecked();
        const basics = examples.getByText("Basics", { exact: false }).first();
        await basics.tap();
        await expect(toggle).toBeChecked();
        const lrc = examples.getByText("LRC Circuit", { exact: true }).first();
        await expect(lrc).toBeVisible();

        // Holding the request proves that the menu closes as soon as the item is chosen.
        let finishResponse!: () => void;
        const responseGate = new Promise<void>(resolve => { finishResponse = resolve; });
        await page.route("**/circuits/lrc.txt", async route => {
            await responseGate;
            await route.continue();
        });
        try {
            await lrc.tap();
            await expect(toggle).not.toBeChecked();
            await expect(menu.locator("table")).toBeHidden();
        } finally {
            finishResponse();
        }
        await expect.poll(async () => (await sim.elements()).some(e => e.type === "InductorElm")).toBe(true);
    });
});
