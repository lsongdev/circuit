import { test, expect } from "@playwright/test";

for (const entry of ["./", "index.html", "circuitjs.html"]) {
    test(`simulator starts at the canonical entry from ${entry}`, async ({ page }) => {
        const query = "?uitest=1&running=false&startCircuit=blank.txt";
        await page.goto(entry + query + "#entry-test");
        await page.waitForFunction(() => (window as any).__app?.mouse != null);
        await expect(page.locator(".canvasWrapper > canvas")).toBeVisible();
        const url = new URL(page.url());
        expect(url.pathname).toBe(entry === "./" ? "/" : "/index.html");
        expect(url.search).toBe(query);
        expect(url.hash).toBe("#entry-test");
    });
}

for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    test(`simulation toolbar controls remain accessible at ${viewport.width}px`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await page.goto("./?uitest=1&running=false&startCircuit=blank.txt");
        await page.waitForFunction(() => (window as any).__app?.mouse != null);
        const controls = page.locator(".simulationControls > button");
        await expect(controls).toHaveCount(3);
        for (let i = 0; i < 3; i++) await expect(controls.nth(i)).toBeVisible();
        await expect(controls.nth(0).locator("svg")).toBeVisible();
        await expect(page.locator("#painel")).toBeHidden();
        await controls.nth(2).click();
        await expect(page.locator("#painel")).toBeVisible();
        await expect(page.locator("#painel canvas.sliderBar")).toHaveCount(3);
        await page.keyboard.press("Escape");
        await expect(page.locator("#painel")).toBeHidden();
        await controls.nth(0).click();
        await expect.poll(() => page.evaluate(() => (window as any).__app.simRunning)).toBe(true);
        await controls.nth(0).click();
        await expect.poll(() => page.evaluate(() => (window as any).__app.simRunning)).toBe(false);
    });
}
