import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 393, height: 695 }, isMobile: true, hasTouch: true });

test("refits the initial LRC view when the mobile viewport settles without a resize event", async ({ page }) => {
    await page.addInitScript(() => {
        let settled = false;
        // Model a viewport size that becomes current after the first circuit paint.
        Object.defineProperty(window, "innerWidth", { configurable: true, get: () => settled ? 393 : 980 });
        Object.defineProperty(window, "innerHeight", { configurable: true, get: () => settled ? 695 : 1500 });
        Object.assign(window, { settleTestViewport: () => { settled = true; } });
        const proto = CanvasRenderingContext2D.prototype;
        proto.setTransform = new Proxy(proto.setTransform, {
            apply(target, ctx: CanvasRenderingContext2D, args) {
                if (ctx.canvas.isConnected && args.length === 6 && (args[4] !== 0 || args[5] !== 0)) {
                    Object.assign(window, { testCircuitView: {
                        width: ctx.canvas.clientWidth,
                        scale: args[0] / devicePixelRatio,
                        x: args[4] / devicePixelRatio,
                    } });
                }
                return Reflect.apply(target, ctx, args);
            },
        });
    });

    await page.goto("/?startCircuit=lrc.txt");
    const view = () => page.evaluate(() => (window as any).testCircuitView);
    await expect.poll(async () => (await view())?.scale).toBe(1.5);

    // Exclude the existing one-second fallback tied to the resize event.
    await page.waitForTimeout(1100);
    await page.evaluate(() => (window as any).settleTestViewport());
    await expect.poll(async () => {
        const camera = await view();
        return camera?.width === 393 && camera.scale < 1 &&
            176 * camera.scale + camera.x > 0 &&
            448 * camera.scale + camera.x < 393 &&
            Math.abs(312 * camera.scale + camera.x - 393 / 2) < 12; // allow for labels and switch geometry in the fitted bounds
    }).toBe(true);
});
