import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true });

test("the iOS home-screen window keeps the oscilloscope above the Home indicator", async ({ page, request }) => {
    await page.addInitScript(() => {
        Object.defineProperty(navigator, "standalone", { configurable: true, value: true });
    });
    await page.goto("/?startCircuit=lrc.txt");
    const canvas = page.locator(".canvasWrapper > canvas");
    await expect(canvas).toBeVisible();
    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute("content", /viewport-fit=cover/);
    const icon = page.locator('link[rel="apple-touch-icon"]');
    await expect(icon).toHaveAttribute("sizes", "180x180");
    const image = await request.get("/apple-touch-icon.png");
    expect(image.ok()).toBe(true);
    const bytes = await image.body();
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([180, 180]);

    // Desktop engines have zero native insets. Inject the iPhone's bottom inset,
    // then verify both the layout and the canvas backing height are recalculated.
    for (const inset of [34, 21]) {
        await page.evaluate(value => {
            document.documentElement.style.setProperty("--app-bottom-inset", value + "px");
        }, inset);
        await expect.poll(() => canvas.evaluate(element => Math.round(innerHeight - element.getBoundingClientRect().bottom)))
            .toBe(inset);
        const scope = page.locator(".scopeStatus");
        await expect(scope).toBeVisible();
        const colors = await scope.evaluate(element => [
            getComputedStyle(document.body).backgroundColor,
            getComputedStyle(element).backgroundColor,
        ]);
        expect(colors).toEqual(["rgb(17, 17, 17)", "rgb(17, 17, 17)"]);
        expect(await scope.evaluate(element => Math.round(innerHeight - element.getBoundingClientRect().bottom))).toBe(inset);
    }
});

test("the safe-area background follows the circuit canvas and printable scope", async ({ page }) => {
    await page.addInitScript(() => {
        Object.defineProperty(navigator, "standalone", { configurable: true, value: true });
    });
    await page.goto("/?startCircuit=blank.txt");
    await expect(page.locator(".canvasWrapper > canvas")).toBeVisible();
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(0, 0, 0)");
    await page.goto("/?startCircuit=lrc.txt&whiteBackground=true");
    await expect(page.locator(".scopeStatus")).toHaveCSS("background-color", "rgb(238, 238, 238)");
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(238, 238, 238)");
});

test("normal Safari-style tab has no extra bottom padding", async ({ page }) => {
    await page.goto("/?startCircuit=lrc.txt");
    await expect(page.locator('meta[name="viewport"]')).not.toHaveAttribute("content", /viewport-fit=cover/);
    await expect.poll(() => page.locator(".canvasWrapper > canvas").evaluate(element =>
        Math.round(innerHeight - element.getBoundingClientRect().bottom))).toBe(0);
});
