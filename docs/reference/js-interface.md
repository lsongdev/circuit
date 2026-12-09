# Circuit Simulator JavaScript Interface Documentation

Circuit exposes a browser JavaScript API, `window.CircuitJS1`. A host application can observe a running circuit, drive inputs, and exchange signals with its own controls or simulations. No particular external emulator is required.

## What the API can do

- **Observe signals.** Use `getNodeVoltage(name)` to read a labeled node in volts. Use `getElements()` to inspect supported element data such as terminal voltages and current.
- **Drive inputs.** Place an *External Voltage* element in the circuit and use `setExtVoltage(name, volts)` to drive it by name. A labeled node is a passive measurement point, not a voltage source.
- **Coordinate simulation.** Start or pause with `setSimRunning()`. Read simulated time and step size with `getTime()` and `getTimeStep()`, both in seconds. Use `ontimestep` to exchange signals at the simulation step, `onupdate` to refresh a display, and `onanalyze` to respond when Circuit analyzes the circuit again.
- **Load and inspect circuits.** Import or export Circuit's text format, inspect supported subcircuits, or export a rendered SVG.

## Exchange signals with another application

Give each measurement node and external voltage source an agreed name. In the simulation-step callback, read the measurements, let the external application update its state, and write the resulting voltages to the sources. Circuit exchanges volts and simulated seconds; pin mappings, digital thresholds, and external clock synchronization are the host application's responsibility.

    sim.ontimestep = (sim) => {
        const sensed = sim.getNodeVoltage("sense");
        sim.setExtVoltage("drive", sensed > 2.5 ? 5 : 0);
    };

This example assumes separate `sense` and `drive` points. The repository's `examples/avr8js/` demo uses the same interface to exchange signals with a simulated Arduino: ADC and digital inputs read circuit voltages, and digital outputs drive external voltage sources.

## Setup

Wait for `oncircuitjsloaded` before using the API. A host page that accesses `CircuitJS1` directly through an embedded iframe must share the simulator's origin (scheme, host, and port). The API does not provide a cross-origin `postMessage` bridge.

    <iframe id="circuitFrame" src="circuitjs.html?startCircuit=jsinterface.txt" width="800" height="550"></iframe>

    ...

    <script>

    var iframe = document.getElementById("circuitFrame");

    // Wait for the circuit simulator to load
    iframe.contentWindow.oncircuitjsloaded = function() {
        // Simulator is loaded, initialize your code here
        sim = iframe.contentWindow.CircuitJS1;

        // Set up callbacks for updates, analysis, and time steps (all optional)
        sim.onupdate = didUpdate;
        sim.ontimestep = didStep;
        sim.onanalyze = didAnalyze;
    };

## Available CircuitJS1 Methods

### `setSimRunning(boolean run)`

- **Description:** Starts or stops the simulation.
- **Parameters:**
  - `run` (boolean): `true` to start the simulation, `false` to stop it.
- **Example:** `CircuitJS1.setSimRunning(true);`

### `getTime()`

- **Description:** Retrieves the current simulation time.
- **Returns:** The simulation time in seconds as a number.
- **Example:** `var time = CircuitJS1.getTime();`

### `getTimeStep()`

- **Description:** Gets the current time step of the simulation.
- **Returns:** The time step value.
- **Example:** `var timeStep = CircuitJS1.getTimeStep();`

### `setTimeStep(double ts)` (Deprecated)

- **Description:** Sets the time step for the simulation. **Note:** This method is deprecated; changes to time step should be made using `setMaxTimeStep`.
- **Parameters:**
  - `ts` (double): The new time step to set.
- **Example:** `CircuitJS1.setTimeStep(1e-6);` // This is deprecated

### `getMaxTimeStep()`

- **Description:** Returns the maximum time step allowed for the simulation.
- **Returns:** The maximum time step value.
- **Example:** `var maxTimeStep = CircuitJS1.getMaxTimeStep();`

### `setMaxTimeStep(double ts)`

- **Description:** Sets a new maximum time step and also sets the current time step to this value.
- **Parameters:**
  - `ts` (double): The new maximum time step to set.
- **Example:** `CircuitJS1.setMaxTimeStep(1e-3);`

### `isRunning()`

- **Description:** Checks if the simulation is currently running.
- **Returns:** `true` if the simulation is running, `false` otherwise.
- **Example:** `if (CircuitJS1.isRunning()) { ... }`

### `getNodeVoltage(String n)`

- **Description:** Gets the voltage at a labeled node in the circuit.
- **Parameters:**
  - `n` (String): The name of the labeled node.
- **Returns:** The node voltage in volts. An unknown name returns `0`, so that value does not distinguish a missing label from a node at ground.
- **Example:** `var nodeVoltage = CircuitJS1.getNodeVoltage("vsense");`

### `setExtVoltage(String n, double v)`

- **Description:** Sets the voltage of an external voltage element (see Inputs and Sources, Add External Voltage). These are different than labeled nodes, though they look the same. Labeled nodes are passive. Their voltage is determined by the rest of the circuit. External voltage elements are voltage sources. Their voltage is determined by javascript code.
- **Parameters:**
  - `n` (String): The name of the external voltage element to set the voltage for.
  - `v` (double): The voltage value to set.
- **Example:** `CircuitJS1.setExtVoltage("extsin", 5);`

### `getElements()`

- **Description:** Retrieves all elements currently in the circuit.
- **Returns:** An array of circuit elements. See below for methods supported on these element objects.
- **Example:** `var elements = CircuitJS1.getElements();`

### `getSubcircuitPath()`

- **Description:** Returns the model names of the subcircuits being viewed in the UI, outermost first. Returns an empty array when viewing the top-level circuit.
- **Example:** `var path = CircuitJS1.getSubcircuitPath(); // e.g. ["adder-4", "full adder"]`

### `exitSubcircuit()`

- **Description:** When viewing inside a subcircuit, goes back up one level (like the Back button). Returns `false` if already at the top level.
- **Example:** `while (CircuitJS1.exitSubcircuit()) ; // back to the top level`

### `getCircuitAsSVG()`

- **Description:** Exports the current circuit as an SVG string. The result is delivered asynchronously via the `onsvgrendered` callback.

- **Callback:** Set `sim.onsvgrendered` to a function that receives `(sim, svg)` before calling this method.

- **Example:**

      function svgRendered(sim, svg) {
          console.log('here is svg data:', svg);
      }
      sim.onsvgrendered = svgRendered;
      sim.getCircuitAsSVG();

### `exportCircuit()`

- **Description:** Exports the current circuit to a string format for saving or transmission.
- **Returns:** A string representation of the circuit.
- **Example:** `var circuitExport = CircuitJS1.exportCircuit();`

### `importCircuit(String circuit, boolean subcircuitsOnly)`

- **Description:** Imports a circuit from a string, potentially only loading subcircuits.
- **Parameters:**
  - `circuit` (String): The string representation of the circuit to import (as returned by `exportCircuit()`).
  - `subcircuitsOnly` (boolean): If `true`, only subcircuits are imported.
- **Example:** `CircuitJS1.importCircuit(circuitString, false);`

## Circuit Element Methods

### `getType()`

- **Description:** Retrieves the type of the circuit element.
- **Returns:** A string representing the class name of the element.
- **Example:** `var elementType = element.getType();`

### `getInfo()`

- **Description:** Gets information about the circuit element, which might include voltage, current, or other relevant data points.
- **Returns:** An array or object containing information about the element.
- **Example:** `var elementInfo = element.getInfo();`

### `getVoltageDiff()`

- **Description:** Returns the voltage difference across the element. This is particularly useful for two-terminal elements like resistors.
- **Returns:** The voltage difference as a number.
- **Example:** `var voltageDiff = element.getVoltageDiff();`

### `getVoltage(n)`

- **Description:** Gets the voltage at a specific node (or post) of the element.
- **Parameters:**
  - `n` (number): The index of the node to check.
- **Returns:** The voltage at the specified node.
- **Example:** `var nodeVoltage = element.getVoltage(0);`

### `getCurrent()`

- **Description:** Retrieves the current flowing through the element.
- **Returns:** The current as a number.
- **Example:** `var current = element.getCurrent();`

### `getLabelName()` (For LabeledNodeElm)

- **Description:** Returns the name of the label for elements that are labeled nodes.
- **Returns:** The label name as a string.
- **Example:** `var labelName = labelElm.getLabelName();`

### `getPosition()` (For switches, including LogicInputElm)

- **Description:** Returns the switch's current position as a number. For a logic input, 0 is low and 1 is high (2 is the third state of a ternary input). For an SPST switch, 0 is closed and 1 is open. For SPDT and other multi-position switches, it's the index of the selected throw.
- **Example:** `var pos = element.getPosition();`

### `setPosition(value)`, `toggle()` (For LogicInputElm)

- **Description:** Sets the state of a logic input. `value` is `0`/`false` for low and `1`/`true` for high (or 0, 1, 2 for a ternary input). `toggle()` switches to the next state, like clicking it.
- **Example:** `for (const e of sim.getElements()) if (e.getType() == "LogicInputElm") e.setPosition(1);`

### `loadContents(data, startAddr)` (For SRAMElm and ROMElm)

- **Description:** Replaces the memory contents. `data` is one of: an array of values (stored starting at `startAddr`, default 0); an array of runs, `[addr, [values...], addr, [values...], ...]` (`startAddr` is ignored); or a string in the same format as the Contents field in the edit dialog (`"addr: val val val..."`, one line per run). Any previous contents are cleared. Throws an error if the data can't be parsed.
- **Example:** `ram.loadContents([0x3E, 0x05, 0xC9]);`, `ram.loadContents([0, [1, 2, 3], 16, [4, 5]]);` or `ram.loadContents("0: 1 2 3\n16: 4 5");`

### `getContents()`, `getValue(addr)`, `setValue(addr, value)`, `getAddressBits()`, `getDataBits()` (For SRAMElm and ROMElm)

- **Description:** `getContents()` returns the contents as text (Contents field format). `getValue`/`setValue` read or write a single address. `getAddressBits`/`getDataBits` return the memory's size.
- **Example:** `var v = ram.getValue(16); ram.setValue(16, v+1);`

### `getModelName()`, `getChildren()`, `enterSubcircuit()` (For SubcircuitElm)

- **Description:** `getModelName()` returns the name of the subcircuit's model, so you can find a particular subcircuit. `getChildren()` returns the elements inside the subcircuit, without changing the UI. These support the same methods as the elements from `getElements()`, so you can read their voltages and currents, and call `getChildren()` again on nested subcircuits. Wires, labeled nodes and grounds inside the subcircuit are not included. `enterSubcircuit()` switches the UI to view inside the subcircuit (like double-clicking it). This only works if the subcircuit is in the circuit being viewed: to view a nested subcircuit, enter its parent first. It returns `false` if the subcircuit can't be viewed. Use `CircuitJS1.exitSubcircuit()` to go back.

- **Example:**

      var adder = sim.getElements().find(e => e.getType() == "SubcircuitElm" && e.getModelName() == "adder-4");
      var fa = adder.getChildren().find(e => e.getType() == "SubcircuitElm");
      adder.enterSubcircuit();
      fa.enterSubcircuit();   // now viewing adder-4 > full adder
      sim.exitSubcircuit();
      sim.exitSubcircuit();

### `getPostCount()`

- **Description:** Returns the number of posts (connection points) for the element.
- **Returns:** The post count as a number.
- **Example:** `var postCount = element.getPostCount();`

### Callbacks

- **onupdate**: Called when the simulator updates its display (usually 60 times per second).

      sim.onupdate = didUpdate;
      ...
      function didUpdate(sim) {
          // Update UI with simulation data
      }

- **ontimestep**: Called every time step of the simulation.

      sim.ontimestep = didStep;
      ...
      function didStep(sim) {
          // Perform actions per time step
      }

- **onanalyze**: Called when the circuit is analyzed (loaded or edited).

      sim.onanalyze = didAnalyze;
      ...
      function didAnalyze(sim) {
          // React to changes in circuit
      }

- **onswitch**: Called when the user toggles a switch or logic input, by clicking it, by releasing a momentary switch, or with its keyboard shortcut. The second argument is the element, after it's been toggled. It isn't called for changes made with `setPosition()` or `toggle()`.

      sim.onswitch = didSwitch;
      ...
      function didSwitch(sim, elm) {
          console.log(elm.getType() + " is now in position " + elm.getPosition());
      }
