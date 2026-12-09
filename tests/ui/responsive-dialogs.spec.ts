import { test, expect } from "@playwright/test";

test.describe("phone dialogs", () => {
    test.use({ viewport: { width: 320, height: 550 }, hasTouch: true, isMobile: true });

    test("Settings is a bounded modal with a scrolling form and reachable actions", async ({ page }) => {
        await page.goto("./?uitest=1&running=false");
        await page.locator(".toptriggerlabel").tap();
        const options = page.locator(".gwt-MenuBar-horizontal td.gwt-MenuItem").filter({ hasText: /^Options/ });
        await options.tap();
        await options.locator(".menuItem").filter({ hasText: /Settings/ }).tap();
        const dialog = page.locator("dialog.settingsDialog:modal");
        await expect(dialog).toBeVisible();
        await expect(page.locator("input.toptrigger")).not.toBeChecked();
        await expect(page.locator(".gwt-MenuBar-horizontal > table")).toBeHidden();
        await expect(dialog).toHaveAccessibleName("Settings");
        const box = (await dialog.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(11);
        expect(box.x + box.width).toBeLessThanOrEqual(309);
        expect(box.y + box.height).toBeLessThanOrEqual(539);
        const body = dialog.locator(".dialogBody");
        await expect.poll(() => body.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
        expect(await body.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
        await expect(dialog.locator(".editDialogColumns")).toHaveCSS("flex-direction", "column");
        const swatch = dialog.locator(".dialogColorSwatch").first();
        await expect(swatch).toHaveCSS("width", "48px");
        await expect(swatch).toHaveCSS("height", "28px");
        const color = swatch.locator('input[type="color"]');
        await expect(color).toHaveAccessibleName("Positive Color");
        await color.fill("#123456");
        await expect(swatch).toHaveCSS("background-color", "rgb(18, 52, 86)");
        const footer = dialog.locator(".dialogActions");
        await expect(footer.getByRole("button", { name: "Apply" })).toBeInViewport();
        await expect(footer.getByRole("button", { name: "OK" })).toBeInViewport();
        await footer.getByRole("button", { name: "Cancel" }).tap();
        await expect(dialog).toHaveCount(0);
        await expect(page.locator(".gwt-MenuBar-horizontal > table")).toBeHidden();
    });

    test("About shows responsive credits and license links without an iframe", async ({ page }) => {
        await page.goto("./?uitest=1&running=false");
        await page.locator(".toptriggerlabel").tap();
        const file = page.locator(".gwt-MenuBar-horizontal td.gwt-MenuItem").filter({ hasText: /^File/ });
        await file.tap();
        await file.getByText("About...", { exact: true }).tap();
        const dialog = page.locator("dialog.aboutDialog:modal");
        await expect(dialog).toBeVisible();
        await expect(page.locator("input.toptrigger")).not.toBeChecked();
        await expect(page.locator(".gwt-MenuBar-horizontal > table")).toBeHidden();
        await expect(dialog.locator("iframe")).toHaveCount(0);
        await expect(dialog.locator(".ver")).toHaveText(/\d+\.\d+/);
        const body = dialog.locator(".dialogBody");
        await expect(body).toContainText("GNU General Public License");
        expect(await body.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
        const link = dialog.getByRole("link", { name: /authors and licenses/ });
        await expect(link).toHaveAttribute("href", /\/circuitjs\/font\/webfontlicense\.html$/);
        await expect(dialog.getByRole("button", { name: "OK" })).toBeInViewport();
        await page.touchscreen.tap(2, 2);
        await expect(dialog).toHaveCount(0);
        await expect(page.locator(".gwt-MenuBar-horizontal > table")).toBeHidden();
    });
});
