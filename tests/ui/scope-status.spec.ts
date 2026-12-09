import { test, expect } from "@playwright/test";

test.describe("phone simulation status", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("keeps the step and details fixed as the time label changes", async ({ page }) => {
        await page.goto("./?uitest=1&running=false&startCircuit=lrc.txt");
        const status = page.locator(".scopeStatus");
        await expect(status).toBeVisible();
        await expect(status).toHaveCSS("background-color", "rgb(17, 17, 17)");
        const time = status.locator(".scopeStatusTime");
        const step = status.locator(".scopeStatusStep");
        const more = status.locator(".scopeStatusExtra");
        const before = await time.textContent();
        const [stepPosition, morePosition] = await Promise.all([step.boundingBox(), more.boundingBox()]);
        await page.evaluate(() => {
            const app = (window as any).__app;
            app.sim.t = 1234.567;
            app.repaint();
        });
        await expect(time).not.toHaveText(before ?? "");
        expect(await step.boundingBox()).toEqual(stepPosition);
        expect(await more.boundingBox()).toEqual(morePosition);
    });

    test("puts status below full-width scope plots and keeps resonance available", async ({ page }) => {
        await page.goto("./?uitest=1&startCircuit=lrc.txt");
        const status = page.locator(".scopeStatus");
        await expect(status).toBeVisible();
        await expect(status.locator(".scopeStatusLine")).toContainText("time step");
        await expect(status.locator(".scopeStatusLine")).toHaveCSS("font-size", "12px");
        const limits = await page.evaluate(() => {
            const app = (window as any).__app;
            const ui = app.ui;
            const plots = app.scopeManager.scopes.slice(0, app.scopeManager.scopeCount);
            return { width: ui.canvasWidth, height: ui.canvasHeight, rects: plots.map(({ rect }: any) => ({
                right: rect.x + rect.width, bottom: rect.y + rect.height
            })) };
        });
        expect(limits.rects).toHaveLength(3);
        expect(Math.max(...limits.rects.map((rect: any) => rect.right))).toBeGreaterThan(limits.width - 15);
        expect(Math.max(...limits.rects.map((rect: any) => rect.bottom))).toBeLessThanOrEqual(limits.height - 24);
        await expect(status.locator("summary")).toHaveCount(0);
        await expect(status.locator(".scopeStatusExtra")).toBeVisible();
        await expect(status.locator(".scopeStatusExtra")).toContainText("res.f");
        const rows = await status.locator(".scopeStatusLine > span").evaluateAll(elms =>
            elms.map(el => ({ top: el.getBoundingClientRect().top, fits: el.scrollWidth <= el.clientWidth }))
        );
        expect(new Set(rows.map(row => row.top)).size).toBe(1);
        expect(rows.every(row => row.fits)).toBe(true);
        await expect(status).toHaveCSS("height", "24px");
    });
});

test("desktop keeps the original scope status layout", async ({ page }) => {
    await page.goto("./?uitest=1&startCircuit=lrc.txt");
    await page.waitForFunction(() => (window as any).__app?.scopeManager.scopeCount === 3);
    await expect(page.locator(".scopeStatus")).toBeHidden();
    expect(await page.evaluate(() => {
        const app = (window as any).__app;
        return app.ui.canvasWidth - app.scopeManager.scopes[2].rightEdge();
    })).toBeGreaterThan(150);
});
