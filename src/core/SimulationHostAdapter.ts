import type { SimulationHost, SimulationExternalPin } from "./SimulationHost";
import type { CircuitElm } from "../elements/CircuitElm";
import type { Point } from "../graphics/Point";

// Transitional adapter for the existing browser application and legacy test
// harnesses. Keep their mutable state live; never copy the circuit or UI lists.
export interface LegacySimulationApp {
    elmList: CircuitElm[];
    ui: {
        elmList: CircuitElm[];
        subcircuitStack?: { model: { extList: SimulationExternalPin[] } }[];
        steps: number;
        lastFrameTime: number;
    };
    postDrawList: Point[];
    badConnectionList: Point[];
    railsWithoutGround: boolean;
    showResistanceInVoltageSources: boolean;
    scopeElmArr: CircuitElm[] | null;
    analyzeFlag: boolean;
    dumpMatrix: boolean;
    simRunning: boolean;
    minFrameRate: number;
    scopeManager: { canDelayWireProcessing(): boolean };
    jsInterface?: { callAnalyzeHook(): void } | null;
    getIterCount(): number;
    setStopElm(element: CircuitElm | null, message: string | null): void;
    setSimRunning(running: boolean): void;
    onTimeStep(): void;
}

export function createSimulationHost(
    app: LegacySimulationApp,
    translate: (message: string) => string = message => message,
): SimulationHost {
    return {
        get elements() { return app.elmList; },
        get displayElements() { return app.ui.elmList; },
        get externalPins() {
            const stack = app.ui.subcircuitStack;
            return stack?.[stack.length - 1]?.model.extList ?? [];
        },
        get postDrawList() { return app.postDrawList; },
        set postDrawList(value) { app.postDrawList = value; },
        get badConnectionList() { return app.badConnectionList; },
        set badConnectionList(value) { app.badConnectionList = value; },
        get railsWithoutGround() { return app.railsWithoutGround; },
        set railsWithoutGround(value) { app.railsWithoutGround = value; },
        get showResistanceInVoltageSources() { return app.showResistanceInVoltageSources; },
        set showResistanceInVoltageSources(value) { app.showResistanceInVoltageSources = value; },
        get scopeElements() { return app.scopeElmArr; },
        set scopeElements(value) { app.scopeElmArr = value; },
        get dumpMatrix() { return app.dumpMatrix; },
        set dumpMatrix(value) { app.dumpMatrix = value; },
        get running() { return app.simRunning; },
        get minFrameRate() { return app.minFrameRate; },
        get lastFrameTime() { return app.ui.lastFrameTime; },
        now: () => Date.now(),
        getIterationCount: () => app.getIterCount(),
        canDelayWireProcessing: () => app.scopeManager.canDelayWireProcessing(),
        clearAnalysisRequest: () => { app.analyzeFlag = false; },
        setRunning: running => app.setSimRunning(running),
        setStop: (element, message) => app.setStopElm(element, message === null ? null : translate(message)),
        onIteration: () => { app.ui.steps++; },
        onAnalyze: () => app.jsInterface?.callAnalyzeHook(),
        onTimeStep: () => app.onTimeStep(),
    };
}
