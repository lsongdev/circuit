/*
    Copyright (C) Paul Falstad and Iain Sharp

    This file is part of CircuitJS1.

    CircuitJS1 is free software: you can redistribute it and/or modify
    it under the terms of the GNU General Public License as published by
    the Free Software Foundation, either version 2 of the License, or
    (at your option) any later version.

    CircuitJS1 is distributed in the hope that it will be useful,
    but WITHOUT ANY WARRANTY; without even the implied warranty of
    MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
    GNU General Public License for more details.

    You should have received a copy of the GNU General Public License
    along with CircuitJS1.  If not, see <http://www.gnu.org/licenses/>.
*/

import type { Editable } from "../../editor/Editable";
import { EditInfo } from "../../editor/EditInfo";
import { Choice } from "../components/Choice";
import { Checkbox } from "../components/Checkbox";
import { Color } from "../../graphics/Color";
import { CircuitElm } from "../../elements/CircuitElm";
import { CirSim } from "../../core/CirSim";
import { SimulationManager } from "../../core/SimulationManager";
import { Locale } from "../Locale";

const uiThemes = [
    ["system", "Follow System"], ["light", "Light"], ["dark", "Dark"],
] as const;

export class EditOptions implements Editable {
    app: CirSim;
    sim: SimulationManager;

    constructor(a: CirSim, s: SimulationManager) { this.app = a; this.sim = s; }

    getEditTitle(): string { return "Settings"; }

    getEditInfo(n: number): EditInfo | null {
        if (n === 0)
            return new EditInfo("Time step size (s)", this.sim.maxTimeStep, 0, 0).setPositive();
        if (n === 1)
            return new EditInfo("Range for voltage color (V)",
                CircuitElm.voltageRange, 0, 0).setPositive();
        if (n === 2) {
            const ei = new EditInfo("Language", 0, -1, -1);
            ei.choice = new Choice();
            for (const [id, name] of Locale.languageChoices)
                ei.choice.add(id === "auto" ? Locale.LS(name) : name);
            const preference = Locale.languagePreference();
            ei.choice.select(Locale.languageChoices.findIndex(([id]) => id === preference));
            return ei;
        }
        if (n === 3) {
            const ei = new EditInfo("Theme", 0, -1, -1);
            ei.choice = new Choice();
            for (const [, label] of uiThemes)
                ei.choice.add(Locale.LS(label));
            const current = document.documentElement.dataset.theme ?? "system";
            ei.choice.select(Math.max(0, uiThemes.findIndex(([theme]) => theme === current)));
            return ei;
        }
        if (n === 4) {
            const ei = new EditInfo("", 0, -1, -1);
            ei.checkbox = new Checkbox("Show Properties on Create", this.app.showPropsOnCreate);
            return ei;
        }
        if (n === 5) {
            const ei = new EditInfo("", 0, -1, -1);
            ei.checkbox = new Checkbox("Show Properties on Click", this.app.showPropsOnClick);
            return ei;
        }
        if (n === 6)
            return new EditInfo("Positive Color", CircuitElm.positiveColor.getHexValue()).setIsColor().newColumnMethod();
        if (n === 7)
            return new EditInfo("Negative Color", CircuitElm.negativeColor.getHexValue()).setIsColor();
        if (n === 8)
            return new EditInfo("Neutral Color", CircuitElm.neutralColor.getHexValue()).setIsColor();
        if (n === 9)
            return new EditInfo("Selection Color", CircuitElm.selectColor.getHexValue()).setIsColor();
        if (n === 10)
            return new EditInfo("Current Color", CircuitElm.currentColor.getHexValue()).setIsColor();
        if (n === 11) {
            const ei = new EditInfo("", 0, -1, -1);
            ei.button = { label: Locale.LS("Reset Colors to Default") };
            return ei;
        }
        if (n === 12)
            return new EditInfo("# of Decimal Digits (short format)", CircuitElm.shortDecimalDigits).setInteger();
        if (n === 13)
            return new EditInfo("# of Decimal Digits (long format)", CircuitElm.decimalDigits).setInteger().newColumnMethod();
        if (n === 14) {
            const ei = new EditInfo("", 0, -1, -1);
            ei.checkbox = new Checkbox("Developer Mode", this.app.developerMode);
            return ei;
        }
        if (n === 15)
            return new EditInfo("Minimum Target Frame Rate", this.app.minFrameRate).setPositive();
        if (n === 16)
            return new EditInfo("Mouse Wheel Sensitivity", this.app.mouse.wheelSensitivity).setPositive();
        if (n === 17) {
            const ei = new EditInfo("", 0, -1, -1);
            ei.checkbox = new Checkbox("Edit Values With Mouse Wheel", this.app.ui.mouseWheelEdit);
            return ei;
        }
        if (n === 18) {
            const ei = new EditInfo("", 0, -1, -1);
            const help = document.createElement("div");
            help.style.cssText = "font-size:85%;opacity:0.75;margin-top:-4px;";
            help.textContent = Locale.LS(this.app.menus.isMac
                ? "Alt+Wheel or Cmd+Wheel always edits values."
                : "Alt+Wheel always edits values.");
            ei.widget = help;
            return ei;
        }
        if (n === 19) {
            const ei = new EditInfo("", 0, -1, -1);
            ei.checkbox = new Checkbox("Auto-Run DC Operating Point on Reset", this.app.autoDCOnReset);
            return ei;
        }
        if (n === 20) {
            const ei = new EditInfo("", 0, -1, -1);
            ei.checkbox = new Checkbox("Auto-Adjust Timestep", this.sim.adjustTimeStep);
            return ei;
        }
        if (n === 21) {
            const ei = new EditInfo("Matrix Solver", 0, -1, -1);
            ei.choice = new Choice();
            ei.choice.add(Locale.LS("Auto"));
            ei.choice.add(Locale.LS("Dense (Crout's LU)"));
            ei.choice.add(Locale.LS("Sparse (CSC LU)"));
            ei.choice.select(this.sim.solverType);
            return ei;
        }
        if (n === 22)
            return new EditInfo("Value Label Font Size", CircuitElm.valueFontSize);

        // add new options here (before the adjustTimeStep conditional below)

        if (n === 23 && this.sim.adjustTimeStep)
            return new EditInfo("Minimum time step size (s)", this.sim.minTimeStep, 0, 0).setPositive();

        // do not add new options here because they will be hidden unless adjustTimeStep is set

        return null;
    }

    setEditValue(n: number, ei: EditInfo): void {
        if (n === 0) {
            this.sim.maxTimeStep = ei.value;

            // if timestep changed manually, prompt before changing it again
            // AudioOutputElm.okToChangeTimeStep = false;
        }
        if (n === 1)
            CircuitElm.voltageRange = ei.value;
        if (n === 2) {
            const lang = Locale.languageChoices[ei.choice!.getSelectedIndex()]?.[0];
            if (lang == null || lang === Locale.languagePreference())
                return;
            try {
                Locale.setLanguagePreference(lang);
            } catch {
                window.alert(Locale.LS("Can't set language"));
                return;
            }
            if (window.confirm(Locale.LS("Must restart to set language.  Restart now?")))
                window.location.reload();
        }
        if (n === 3) {
            const theme = uiThemes[ei.choice!.getSelectedIndex()]?.[0];
            if (theme != null)
                this.app.ui.setTheme(theme);
        }
        if (n === 4) {
            this.app.showPropsOnCreate = ei.checkbox!.getState();
            this.app.ui.setOptionInStorage("showPropsOnCreate", this.app.showPropsOnCreate);
        }
        if (n === 5) {
            this.app.showPropsOnClick = ei.checkbox!.getState();
            this.app.ui.setOptionInStorage("showPropsOnClick", this.app.showPropsOnClick);
        }
        if (n === 6) {
            CircuitElm.positiveColor = this.setColor("positiveColor", ei, Color.green);
            CircuitElm.setColorScale();
        }
        if (n === 7) {
            CircuitElm.negativeColor = this.setColor("negativeColor", ei, Color.red);
            CircuitElm.setColorScale();
        }
        if (n === 8) {
            CircuitElm.neutralColor = this.setColor("neutralColor", ei, Color.gray);
            CircuitElm.setColorScale();
        }
        if (n === 9)
            CircuitElm.selectColor = this.setColor("selectColor", ei, Color.cyan);
        if (n === 10)
            CircuitElm.currentColor = this.setColor("currentColor", ei, Color.yellow);
        if (n === 11) {
            // Reset all colors to defaults
            const stor = typeof localStorage !== 'undefined' ? localStorage : null;
            if (stor != null) {
                stor.removeItem("positiveColor");
                stor.removeItem("negativeColor");
                stor.removeItem("neutralColor");
                stor.removeItem("selectColor");
                stor.removeItem("currentColor");
            }
            this.app.ui.setColors(null, null, null, null, null);
            ei.newDialog = true;
        }
        if (n === 12)
            CircuitElm.setDecimalDigits(Math.trunc(ei.value), true, true);
        if (n === 13)
            CircuitElm.setDecimalDigits(Math.trunc(ei.value), false, true);
        if (n === 14)
            this.app.developerMode = ei.checkbox!.getState();
        if (n === 15)
            this.app.minFrameRate = ei.value;
        if (n === 16) {
            this.app.mouse.wheelSensitivity = ei.value;
            const stor = typeof localStorage !== 'undefined' ? localStorage : null;
            if (stor != null)
                stor.setItem("wheelSensitivity", this.app.mouse.wheelSensitivity.toString());
        }
        if (n === 17) {
            this.app.ui.mouseWheelEdit = ei.checkbox!.getState();
            this.app.ui.setOptionInStorage("mouseWheelEdit", this.app.ui.mouseWheelEdit);
        }
        if (n === 19)
            this.app.autoDCOnReset = ei.checkbox!.getState();
        if (n === 20) {
            this.sim.adjustTimeStep = ei.checkbox!.getState();
            ei.newDialog = true;
        }
        if (n === 21) {
            const newType = ei.choice!.getSelectedIndex();
            if (newType !== this.sim.solverType) {
                this.sim.solverType = newType;
                this.app.needAnalyze();
            }
        }
        if (n === 22)
            CircuitElm.setValueFontSize(ei.value > 0 ? Math.trunc(ei.value) : 12);
        if (n === 23 && ei.value > 0)
            this.sim.minTimeStep = ei.value;
    }

    setColor(name: string, ei: EditInfo, def: Color): Color {
        let val = ei.textf.value;
        if (val.length === 0)
            val = def.getHexValue();
        const stor = typeof localStorage !== 'undefined' ? localStorage : null;
        if (stor != null)
            stor.setItem(name, val);
        return new Color(val);
    }
}
