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
import { moduleBaseURL } from "../ModuleBase";

// Simplified from util/Locale.java

export class Locale {
    static ohmString = "Ω";
    static muString  = "μ";

    static localizationMap: Map<string, string> = new Map();

    static LS(s: string): string {
        if (s == null)
            return s;

        if (s.length === 0)
            return s;

        const sm = Locale.localizationMap.get(s);
        if (sm != null)
            return sm;

        // use trailing ~ to differentiate strings that are the same in English but need
        // different translations.
        // remove these if there's no translation.
        const ix = s.indexOf('~');
        if (ix !== s.length - 1)
            return s;

        s = s.substring(0, ix);
        const sm2 = Locale.localizationMap.get(s);
        if (sm2 != null)
            return sm2;

        return s;
    }

    // Look up a catalog entry without the LS() fallback: returns null when the
    // key is absent, so callers can tell "not translated" from "translated to
    // the same text". Used for non-UI entries such as "search:<ElmClass>".
    static lookup(s: string): string | null {
        if (s == null || s.length === 0)
            return null;
        const sm = Locale.localizationMap.get(s);
        return (sm != null) ? sm : null;
    }

    static weAreInUS(orCanada: boolean): boolean {
        try {
            const languages = navigator.languages;
            const l = (languages && languages.length > 0 ? languages[0] : navigator.language) || "";
            if (l.length > 2) {
                const region = l.slice(-2).toUpperCase();
                return region === "US" || (region === "CA" && orCanada);
            }
            return false;
        } catch (e) { return false; }
    }

    static weAreInGermany(): boolean {
        try {
            const languages = navigator.languages;
            const l = (languages && languages.length > 0 ? languages[0] : navigator.language) || "";
            return l.toUpperCase().startsWith("DE");
        } catch (e) { return false; }
    }

    // Catalog IDs are shared with Settings. Older catalogs use csx and kr,
    // whereas browser language tags use the standard cs and ko.
    static readonly languageChoices = [
        ["auto", "Auto"], ["csx", "Čeština"], ["da", "Dansk"], ["de", "Deutsch"],
        ["en", "English"], ["es", "Español"], ["fi", "Suomi"], ["fr", "Français"],
        ["it", "Italiano"], ["nb", "Norsk bokmål"], ["pl", "Polski"], ["pt", "Português"],
        ["ru", "Русский"], ["zh", "简体中文"], ["zh-tw", "繁體中文"], ["ja", "日本語"], ["kr", "한국어"],
    ] as const;

    static matchLanguage(tag: string | null): string | null {
        const parts = tag?.trim().toLowerCase().replace(/_/g, "-").split("-");
        if (!parts?.[0] || parts[0] === "auto")
            return null;
        const [lang, first, second] = parts;
        if (lang === "zh") {
            if (first === "hans" || first === "chs")
                return "zh";
            if (first === "hant" || first === "cht")
                return "zh-tw";
            return [first, second].some(part => part === "tw" || part === "hk" || part === "mo") ? "zh-tw" : "zh";
        }
        const catalog = ({ cs: "csx", ko: "kr", no: "nb" } as Record<string, string>)[lang] ?? lang;
        return Locale.languageChoices.some(([id]) => id === catalog) ? catalog : null;
    }

    static languagePreference(): string {
        const fromURL = new URLSearchParams(window.location.search).get("lang");
        if (fromURL != null)
            return Locale.matchLanguage(fromURL) ?? "auto";
        try {
            return Locale.matchLanguage(window.localStorage.getItem("language")) ?? "auto";
        } catch {
            return "auto";
        }
    }

    static setLanguagePreference(selection: string): void {
        if (selection === "auto")
            window.localStorage.removeItem("language");
        else
            window.localStorage.setItem("language", selection);
        // An explicit change in Settings supersedes the current URL override,
        // while keeping any circuit parameters and hash intact.
        const url = new URL(window.location.href);
        if (url.searchParams.has("lang")) {
            url.searchParams.delete("lang");
            window.history.replaceState(window.history.state, "", url);
        }
    }

    private static browserLanguage(): string {
        const candidates = [...(navigator.languages ?? []), navigator.language];
        return candidates.map(tag => Locale.matchLanguage(tag)).find(lang => lang != null) ?? "en";
    }

    // Ported from circuitjs1.java: circuitjs1.convertUnicodeEscapes()
    static convertUnicodeEscapes(input: string): string {
        if (input.indexOf("\\u") < 0)
            return input;
        let result = "";
        const length = input.length;
        let i = 0;

        while (i < length) {
            if (i + 5 < length && input.charAt(i) === '\\' && input.charAt(i + 1) === 'u') {
                // Found a Unicode escape sequence
                const hexCode = input.substring(i + 2, i + 6);
                const codePoint = /^[0-9a-fA-F]{4}$/.test(hexCode) ? parseInt(hexCode, 16) : NaN;
                if (!isNaN(codePoint)) {
                    // Convert hex code to a Unicode character
                    result += String.fromCharCode(codePoint);
                    i += 6;  // Skip past the escape sequence
                } else {
                    // If the hex code is invalid, append as is
                    result += "\\u" + hexCode;
                    i += 6;
                }
            } else {
                // Normal character, just append it
                result += input.charAt(i);
                i++;
            }
        }
        return result;
    }

    // Ported from circuitjs1.java: circuitjs1.processLocale()
    static processLocale(data: string): Map<string, string> {
        const localizationMap = new Map<string, string>();
        const lines = data.split(/\r?\n/);
        for (let i = 0; i !== lines.length; i++) {
            let line = lines[i];
            if (line.length === 0)
                continue;
            if (line.charAt(0) !== '"') {
                console.log("ignoring line in string catalog: " + line);
                continue;
            }
            line = Locale.convertUnicodeEscapes(line);
            const q2 = line.indexOf('"', 1);
            if ((q2 < 0)
                || (line.charAt(q2 + 1) !== '=')
                || (line.charAt(q2 + 2) !== '"')
                || (line.charAt(line.length - 1) !== '"')) {
                console.log("ignoring line in string catalog: " + line);
                continue;
            }
            const str1 = line.substring(1, q2);
            const str2 = line.substring(q2 + 3, line.length - 1);
            localizationMap.set(str1, str2);
        }
        return localizationMap;
    }

    // Ported from circuitjs1.java: circuitjs1.loadLocale()
    static async load(): Promise<void> {
        const preference = Locale.languagePreference();
        const lang = preference === "auto" ? Locale.browserLanguage() : preference;
        // Keep the document language tag standard even where catalog IDs are not.
        const tags: Record<string, string> = { csx: "cs", kr: "ko", zh: "zh-Hans", "zh-tw": "zh-Hant" };
        document.documentElement.lang = tags[lang] ?? lang;

        // locale_en.txt is the base layer: it holds the language-neutral search
        // abbreviations ("gnd", "vcc", "dff"), so they work in every locale.
        // The selected language is loaded on top and overrides entries.
        const base = await Locale.fetchCatalog("en");
        if (lang === "en") {
            Locale.localizationMap = base;
            return;
        }

        const localized = await Locale.fetchCatalog(lang);
        const merged = new Map<string, string>(base);
        localized.forEach((value, key) => merged.set(key, value));
        Locale.localizationMap = merged;
    }

    // Fetches and parses one catalog. A missing or broken file yields an empty
    // map instead of throwing, so a locale without a catalog still works.
    private static async fetchCatalog(lang: string): Promise<Map<string, string>> {
        const url = moduleBaseURL + "locale/locale_" + lang + ".txt";
        try {
            const response = await fetch(url);
            if (response.ok) {
                const text = await response.text();
                return Locale.processLocale(text);
            }
            console.log("Bad file server response: " + response.statusText);
        } catch (e) {
            console.log("failed file reading", e);
        }
        return new Map<string, string>();
    }
}
