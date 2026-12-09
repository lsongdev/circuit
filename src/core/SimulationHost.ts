import type { CircuitElm } from "../elements/CircuitElm";
import type { Point } from "../graphics/Point";

export interface SimulationExternalPin {
    readonly name: string;
    readonly busWidth: number;
    readonly busZ: number;
}

// Runtime boundary of the numerical simulator. No browser, application singleton,
// UI manager, localization or scope implementation is required by this contract.
export interface SimulationHost {
    readonly elements: CircuitElm[];
    readonly displayElements: CircuitElm[];
    readonly externalPins: readonly SimulationExternalPin[];

    // Analysis results consumed by the host (e.g. an editor or a headless client).
    postDrawList: Point[];
    badConnectionList: Point[];
    railsWithoutGround: boolean;
    showResistanceInVoltageSources: boolean;
    scopeElements: CircuitElm[] | null;

    // Scheduling policy and state remain owned by the host.
    dumpMatrix: boolean;
    readonly running: boolean;
    readonly minFrameRate: number;
    readonly lastFrameTime: number;
    now(): number;
    getIterationCount(): number;
    canDelayWireProcessing(): boolean;
    clearAnalysisRequest(): void;
    setRunning(running: boolean): void;
    setStop(element: CircuitElm | null, message: string | null): void;

    onIteration(): void;
    onAnalyze(): void;
    onTimeStep(): void;
}
