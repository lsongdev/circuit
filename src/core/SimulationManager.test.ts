// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { SimulationManager, SimStoppedError } from "./SimulationManager";
import { CircuitMatrix } from "./CircuitMatrix";
import { CircuitNode } from "./CircuitNode";
import type { SimulationHost } from "./SimulationHost";

function makeHost(): SimulationHost {
    const elements: SimulationHost["elements"] = [];
    return {
        elements, displayElements: elements, externalPins: [],
        postDrawList: [], badConnectionList: [], railsWithoutGround: false,
        showResistanceInVoltageSources: true, scopeElements: null,
        dumpMatrix: false, running: true, minFrameRate: 20, lastFrameTime: 0,
        now: () => 100, getIterationCount: () => 1,
        canDelayWireProcessing: () => false,
        clearAnalysisRequest: vi.fn(), setRunning: vi.fn(), setStop: vi.fn(),
        onIteration: vi.fn(), onAnalyze: vi.fn(), onTimeStep: vi.fn(),
    };
}

describe("simulation host boundary", () => {
    it("analyzes an empty circuit without browser state", () => {
        const host = makeHost();
        host.railsWithoutGround = true;
        const sim = new SimulationManager(host);
        sim.analyzeCircuit();
        expect(host.setStop).toHaveBeenCalledWith(null, null);
        expect(host.postDrawList).toEqual([]);
        expect(host.badConnectionList).toEqual([]);
        expect(host.railsWithoutGround).toBe(false);
    });

    it("reports raw errors and stops through the host", () => {
        const host = makeHost();
        const sim = new SimulationManager(host);
        sim.matrices = [new CircuitMatrix()];
        expect(() => sim.stop("Singular matrix!", null)).toThrow(SimStoppedError);
        expect(host.setStop).toHaveBeenCalledWith(null, "Singular matrix!");
        expect(host.setRunning).toHaveBeenCalledWith(false);
        expect(host.clearAnalysisRequest).toHaveBeenCalledOnce();
        expect(sim.matrices).toBeNull();
    });

    it("solves a stamped linear circuit using only an injected clock and host", () => {
        expect(typeof document).toBe("undefined");
        const host = makeHost();
        const sim = new SimulationManager(host);
        const node = new CircuitNode();
        node.row = 1;
        const matrix = new CircuitMatrix();
        matrix.size = matrix.nodeCount = 1;
        matrix.nodeList = [node];
        node.matrix = matrix;
        matrix.matrix = [[2]];
        matrix.origMatrix = [[2]];
        matrix.origRightSide = [10];
        matrix.rightSide = [0];
        matrix.permute = [0];
        matrix.nodeVoltages = [0];
        matrix.lastNodeVoltages = [0];
        expect(SimulationManager.lu_factor(matrix.matrix, 1, matrix.permute, matrix)).toBe(true);
        sim.matrices = [matrix];
        const element = { startIteration: vi.fn(), doStep: vi.fn(), stepFinished: vi.fn() };
        sim.elmList = sim.elmArr = [element];
        sim.timeStep = sim.maxTimeStep = 1e-6;
        sim.lastIterTime = 1;
        sim.runCircuit(true);
        expect(node.v).toBeCloseTo(5);
        expect(sim.t).toBeCloseTo(1e-6, 12);
        expect(host.onIteration).toHaveBeenCalledOnce();
        expect(host.onTimeStep).toHaveBeenCalledOnce();
        expect(element.stepFinished).toHaveBeenCalledOnce();
        expect(sim.lastIterTime).toBe(100);
    });
});
