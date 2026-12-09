import { test, expect } from "@playwright/test";
import { Sim } from "./fixtures";

test("documentation opens from its index and loads linked images and circuits", async ({ page, baseURL }) => {
    await page.goto("docs/");
    await expect(page.getByRole("heading", { name: "Circuit Simulator documentation" })).toBeVisible();
    await page.getByRole("link", { name: "Reference manual and sample circuits" }).click();
    await page.getByRole("link", { name: "Table of Contents" }).click();
    await page.getByRole("link", { name: "Subcircuits" }).click();
    await expect(page.getByRole("heading", { name: "Subcircuits" })).toBeVisible();
    const images = page.locator("main img");
    await expect(images).toHaveCount(2);
    await expect.poll(() => images.evaluateAll(items =>
        items.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
    await page.getByRole("link", { name: "Here is an example circuit (a bridge rectifier)." }).click();
    await expect(page.locator(".canvasWrapper > canvas")).toBeVisible();
    const circuit = new URL(page.url());
    expect(circuit.pathname).toBe(new URL("index.html", baseURL).pathname);
    expect(circuit.searchParams.get("cct")).toContain("d 304 128 368 192");
});

test("legacy help URLs serve rendered documentation", async ({ request }) => {
    for (const [url, heading] of [
        ["circuitjs/about.html", "About Circuit Simulator"],
        ["customfunction.html", "Controlled Source Output Function"],
        ["customlogic.html", "Custom Logic"],
        ["customtransformer.html", "Custom Transformer"],
        ["subcircuits.html", "Subcircuits"],
        ["opampreal.html", "Real Op-Amps"],
    ]) {
        const response = await request.get(url);
        expect(response.ok(), url).toBe(true);
        expect(await response.text()).toContain("<h1>" + heading + "</h1>");
    }
});

test("help calculators respond to edits and generate circuit links", async ({ page }) => {
    await page.goto("diodecalc.html");
    const coefficient = page.locator("#values");
    const previousCoefficient = await coefficient.textContent();
    await page.getByLabel("Forward voltage").fill("0.75");
    await expect(coefficient).not.toHaveText(previousCoefficient!);
    const diodeExample = await page.getByRole("link", { name: "link to example circuit" }).getAttribute("href");
    expect(new URL(diodeExample!).searchParams.get("cct")).toContain("40 0.75");

    await page.goto("crystal.html");
    const resonances = page.locator("#result");
    const previousResonances = await resonances.textContent();
    await page.getByLabel("Parallel Capacitor").fill("45p");
    await expect(resonances).not.toHaveText(previousResonances!);
    const crystalExample = page.getByRole("link", { name: "crystal with these parameters" });
    const mainCircuit = await crystalExample.evaluate((link: HTMLAnchorElement) => new URL(link.href).searchParams.get("cct"));
    expect(mainCircuit).toContain("412 112 144 192 144 1 0\\s4.5e-11\\s0 0\\s");

    await page.goto("mosfet-beta.html");
    await page.getByLabel(/use typical value/).first().fill("100m");
    await page.getByLabel(/where measured/).fill("5");
    await page.getByLabel(/Threshold/).fill("3");
    await expect(page.locator("#result")).toHaveText("beta = 5");

    const sim = new Sim(page);
    await sim.open(mainCircuit!);
    await sim.dblclick(152, 144);
    const popup = page.waitForEvent("popup");
    await page.getByRole("link", { name: "Parallel Capacitance", exact: true }).click();
    await expect((await popup).getByRole("heading", { name: "Crystal Model Calculator" })).toBeVisible();
});
