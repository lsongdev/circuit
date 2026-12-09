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

import { Dialog } from "../components/Dialog";
import { Locale } from "../Locale";
import { moduleBaseURL } from "../../ModuleBase";
import aboutMarkup from "../../../docs/help/about.html?raw";

export class AboutBox extends Dialog {
    constructor(version: string) {
        super();
        this.dialogEl.classList.add("responsiveDialog", "aboutDialog");
        this.allowBackdropDismiss();

        const title = document.createElement("h3");
        title.id = "circuit-about-title";
        title.textContent = Locale.LS("About...");
        title.tabIndex = -1;
        title.setAttribute("autofocus", "");
        this.dialogEl.setAttribute("aria-labelledby", title.id);

        // Reuse the bundled credits/license document, but render only its content
        // in the dialog so it inherits the site's theme and responsive layout.
        const about = new DOMParser().parseFromString(aboutMarkup, "text/html").body.querySelector("div")!;
        about.className = "dialogBody";
        about.querySelector(".ver")!.textContent = version;
        for (const paragraph of about.querySelectorAll("p[style]"))
            paragraph.removeAttribute("style");

        const aboutURL = import.meta.env.DEV
            ? new URL("circuitjs/about.html", moduleBaseURL)
            : new URL("about.html", moduleBaseURL);
        for (const link of about.querySelectorAll<HTMLAnchorElement>("a[href]")) {
            link.href = new URL(link.getAttribute("href")!, aboutURL).href;
            link.target = "_blank";
            link.rel = "noopener";
        }

        const actions = document.createElement("div");
        actions.className = "dialogActions";
        const ok = document.createElement("button");
        ok.textContent = Locale.LS("OK");
        ok.onclick = () => this.closeDialog();
        actions.appendChild(ok);
        this.dialogEl.append(title, about, actions);
        this.show();
    }
}
(window as any).AboutBox = AboutBox;
