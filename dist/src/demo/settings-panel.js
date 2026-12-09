import { enUS } from "../locales/en-US.js";
import { ZurvanDatePicker } from "../components/date-picker.js";
import { fromDate, toDate } from "../core/date-utils.js";
const dateFormats = [
    { value: "localized", label: "Localized", detail: "January 8, 2026" },
    { value: "day-number", label: "Day number", detail: "8" },
    { value: "short-month", label: "Short month", detail: "Jan 8, 2026" },
    { value: "numeric-slash", label: "Numeric /", detail: "01/08/2026" },
    { value: "numeric-dash", label: "Numeric -", detail: "01-08-2026" },
    { value: "iso", label: "ISO", detail: "2026-01-08" },
    { value: "unix-seconds", label: "Unix seconds", detail: "1767830400" },
    { value: "unix-milliseconds", label: "Unix milliseconds", detail: "1767830400000" },
    { value: "custom", label: "Custom pattern", detail: "Build below" },
];
const densities = [
    { value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" },
];
const animations = [
    { value: "performance", label: "Performance" }, { value: "none", label: "None" }, { value: "full", label: "Full" },
];
const displayModes = [
    { value: "popover", label: "Floating popover" }, { value: "inline", label: "Inline block" },
];
const selectionModes = [
    { value: "single", label: "Single date" }, { value: "range", label: "Date range" },
    { value: "multiple", label: "Multiple dates" }, { value: "week", label: "Full week" },
];
const directions = [
    { value: "ltr", label: "Left to right", detail: "English default" },
    { value: "rtl", label: "Right to left", detail: "Right aligned" },
];
const layouts = [
    { value: "horizontal", label: "Horizontal", detail: "Week rows" },
    { value: "vertical", label: "Vertical", detail: "Weekday rows" },
];
function isDateOutputFormat(value) {
    return dateFormats.some((format) => format.value === value);
}
export class DatePickerSettingsPanel {
    container;
    onChange;
    settings;
    rangePickers = [];
    constructor(container, settings, onChange) {
        this.container = container;
        this.onChange = onChange;
        this.settings = settings;
        this.render();
        container.addEventListener("click", this.handleClick);
        container.addEventListener("input", this.handleInput);
        container.addEventListener("change", this.handleChange);
        this.mountRangePickers();
    }
    destroy() {
        this.container.removeEventListener("click", this.handleClick);
        this.container.removeEventListener("input", this.handleInput);
        this.container.removeEventListener("change", this.handleChange);
        this.rangePickers.forEach((picker) => picker.destroy());
        this.rangePickers.length = 0;
        this.container.replaceChildren();
    }
    handleClick = (event) => {
        const target = event.target;
        if (!(target instanceof Element))
            return;
        const button = target.closest("button[data-setting]");
        const setting = button?.dataset["setting"];
        const value = button?.dataset["value"];
        if (!setting || value === undefined || !button)
            return;
        if (setting === "weekStartsOn") {
            const weekStartsOn = Number(value);
            if (!Number.isInteger(weekStartsOn) || weekStartsOn < 0 || weekStartsOn > 6)
                return;
            this.update({ ...this.settings, weekStartsOn });
        }
        else if (setting === "highlightedWeekday") {
            const highlightedWeekday = Number(value);
            if (!Number.isInteger(highlightedWeekday) || highlightedWeekday < 0 || highlightedWeekday > 6)
                return;
            this.update({ ...this.settings, highlightedWeekday });
        }
        else if (setting === "direction" && (value === "ltr" || value === "rtl")) {
            this.update({ ...this.settings, direction: value });
        }
        else if (setting === "layout" && (value === "horizontal" || value === "vertical")) {
            this.update({ ...this.settings, layout: value });
        }
        else if (setting === "outputFormat" && isDateOutputFormat(value)) {
            this.update({ ...this.settings, outputFormat: value });
        }
        else if (setting === "secondaryOutputFormat" && isDateOutputFormat(value)) {
            this.update({ ...this.settings, secondaryOutputFormat: value });
        }
        else if (setting === "density" && (value === "comfortable" || value === "compact")) {
            this.update({ ...this.settings, density: value });
        }
        else if (setting === "animation" && (value === "performance" || value === "none" || value === "full")) {
            this.update({ ...this.settings, animation: value });
        }
        else if (setting === "displayMode" && (value === "popover" || value === "inline")) {
            this.update({ ...this.settings, displayMode: value });
        }
        else if (setting === "selectionMode" && (value === "single" || value === "range" || value === "multiple" || value === "week")) {
            this.update({ ...this.settings, selectionMode: value });
        }
        else if (setting === "disabledRangePolicy" && (value === "all-days" || value === "endpoints")) {
            this.update({ ...this.settings, disabledRangePolicy: value });
        }
        else if (setting === "shortcut" && (value === "this-week" || value === "last-30-days")) {
            const current = this.settings.rangeShortcuts;
            const rangeShortcuts = current.includes(value) ? current.filter((entry) => entry !== value) : [...current, value];
            this.update({ ...this.settings, rangeShortcuts });
        }
        else if (setting === "toggle") {
            if (value === "keepOpenUntilSelection")
                this.toggleSetting("keepOpenUntilSelection");
            if (value === "alwaysOpen")
                this.toggleSetting("alwaysOpen");
            if (value === "scrollNavigation")
                this.toggleSetting("scrollNavigation");
            if (value === "dragToSelectRange")
                this.toggleSetting("dragToSelectRange");
            if (value === "doubleClickToSelectRange")
                this.toggleSetting("doubleClickToSelectRange");
            if (value === "allowInput")
                this.toggleSetting("allowInput");
            if (value === "showClearButton")
                this.toggleSetting("showClearButton");
            if (value === "required")
                this.toggleSetting("required");
            if (value === "enableShortcuts")
                this.toggleSetting("enableShortcuts");
            if (value === "secondaryInputEnabled")
                this.toggleSetting("secondaryInputEnabled");
        }
        else if (setting === "clear-boundary") {
            const { minDate: removedMinDate, maxDate: removedMaxDate, ...rules } = this.settings.availability;
            if (value === "min") {
                void removedMinDate;
                this.updateAvailability({ ...rules, ...(removedMaxDate ? { maxDate: removedMaxDate } : {}) });
            }
            if (value === "max") {
                void removedMaxDate;
                this.updateAvailability({ ...rules, ...(removedMinDate ? { minDate: removedMinDate } : {}) });
            }
        }
        else if (setting === "availability-rule") {
            const rules = [...(this.settings.availability.rules ?? [])];
            if (value === "add")
                rules.push({ type: "weekday", effect: "block", weekdays: [5] });
            if (value === "clear")
                rules.length = 0;
            if (value === "remove") {
                const index = Number(button.dataset["index"]);
                if (Number.isInteger(index) && index >= 0 && index < rules.length)
                    rules.splice(index, 1);
            }
            this.updateAvailability(this.playgroundAvailability(rules), true);
        }
    };
    handleInput = (event) => {
        const target = event.target;
        if (!(target instanceof HTMLInputElement) || !["customFormat", "inputName", "secondaryInputName", "secondaryCustomFormat"].includes(target.name))
            return;
        const settings = target.name === "customFormat"
            ? { ...this.settings, customFormat: target.value }
            : target.name === "secondaryCustomFormat"
                ? { ...this.settings, secondaryCustomFormat: target.value }
                : target.name === "inputName"
                    ? { ...this.settings, inputName: target.value }
                    : { ...this.settings, secondaryInputName: target.value };
        this.onChange(settings);
        this.settings = settings;
    };
    handleChange = (event) => {
        const target = event.target;
        if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement))
            return;
        if (target.dataset["setting"] !== "availability-rule")
            return;
        if (target.dataset["field"] === "combination" && (target.value === "all" || target.value === "any")) {
            this.updateAvailability(this.playgroundAvailability(this.settings.availability.rules ?? [], target.value), true);
            return;
        }
        const index = Number(target.dataset["index"]);
        if (!Number.isInteger(index) || index < 0)
            return;
        const current = this.settings.availability.rules?.[index];
        if (!current)
            return;
        let updated = current;
        if (target.dataset["field"] === "type" && (target.value === "weekday" || target.value === "day-of-month")) {
            updated = target.value === "weekday"
                ? { type: "weekday", effect: current.effect, weekdays: current.type === "weekday" ? current.weekdays : [5] }
                : { type: "day-of-month", effect: current.effect, startDay: current.type === "day-of-month" ? current.startDay : 1, endDay: current.type === "day-of-month" ? current.endDay : 20 };
        }
        else if (target.dataset["field"] === "effect" && (target.value === "allow" || target.value === "block")) {
            updated = { ...current, effect: target.value };
        }
        else if (target.dataset["field"] === "weekdays" && current.type === "weekday" && target instanceof HTMLInputElement) {
            const day = Number(target.value);
            if (!Number.isInteger(day) || day < 0 || day > 6)
                return;
            const weekdays = target.checked
                ? [...new Set([...current.weekdays, day])].sort((a, b) => a - b)
                : current.weekdays.filter((entry) => entry !== day);
            updated = { ...current, weekdays };
        }
        else if ((target.dataset["field"] === "startDay" || target.dataset["field"] === "endDay") && current.type === "day-of-month") {
            const day = Number(target.value);
            if (!Number.isInteger(day) || day < 1 || day > 31)
                return;
            updated = target.dataset["field"] === "startDay"
                ? { ...current, startDay: Math.min(day, current.endDay) }
                : { ...current, endDay: Math.max(day, current.startDay) };
        }
        const rules = [...(this.settings.availability.rules ?? [])];
        rules[index] = updated;
        this.updateAvailability(this.playgroundAvailability(rules), true);
    };
    update(settings) {
        this.onChange(settings);
        this.settings = settings;
        this.render();
        this.mountRangePickers();
    }
    render() {
        const activeElement = document.activeElement;
        const focusTarget = activeElement instanceof HTMLElement && this.container.contains(activeElement)
            ? {
                setting: activeElement.dataset["setting"],
                value: activeElement.dataset["value"],
                field: activeElement.dataset["field"],
                index: activeElement.dataset["index"],
                name: activeElement instanceof HTMLInputElement ? activeElement.name : "",
                start: activeElement instanceof HTMLInputElement ? activeElement.selectionStart : null,
                end: activeElement instanceof HTMLInputElement ? activeElement.selectionEnd : null,
            }
            : null;
        this.rangePickers.forEach((picker) => picker.destroy());
        this.rangePickers.length = 0;
        const content = document.createDocumentFragment();
        const calendar = this.category("Calendar & layout", [
            this.choiceSection("Calendar direction", "direction", this.settings.direction, directions),
            this.choiceSection("Calendar layout", "layout", this.settings.layout, layouts),
            this.weekStartSection(), this.highlightedWeekdaySection(),
            this.choiceSection("Calendar density", "density", this.settings.density, densities),
        ]);
        const selection = this.category("Selection & output", [
            this.choiceSection("Selection mode", "selectionMode", this.settings.selectionMode, selectionModes),
            this.choiceSection("Selected date format", "outputFormat", this.settings.outputFormat, dateFormats),
            this.customFormatSection(), this.secondaryOutputSection(), this.rangeBehaviorSection(),
        ]);
        const behavior = this.category("Input & behavior", [
            this.choiceSection("Animation", "animation", this.settings.animation, animations),
            this.choiceSection("Picker placement", "displayMode", this.settings.displayMode, displayModes),
            this.toggleSection(), this.formSection(),
        ]);
        const availability = this.category("Availability & shortcuts", [this.availabilitySection(), this.shortcutsSection()]);
        availability.classList.add("settings-category--availability");
        content.append(calendar, selection, behavior, availability);
        this.container.replaceChildren(content);
        if (!focusTarget)
            return;
        if (!focusTarget.name && focusTarget.setting === undefined && focusTarget.value === undefined && focusTarget.field === undefined && focusTarget.index === undefined)
            return;
        const replacement = Array.from(this.container.querySelectorAll("button, input, select")).find((element) => {
            if (focusTarget.name && element instanceof HTMLInputElement)
                return element.name === focusTarget.name;
            return element.dataset["setting"] === focusTarget.setting
                && element.dataset["value"] === focusTarget.value
                && element.dataset["field"] === focusTarget.field
                && element.dataset["index"] === focusTarget.index;
        });
        replacement?.focus({ preventScroll: true });
        if (replacement instanceof HTMLInputElement && focusTarget.start !== null && focusTarget.end !== null) {
            replacement.setSelectionRange(focusTarget.start, focusTarget.end);
        }
    }
    category(title, sections) {
        const category = document.createElement("section");
        category.className = "settings-category";
        const heading = document.createElement("h3");
        heading.textContent = title;
        const items = document.createElement("div");
        items.className = "settings-category__items";
        items.append(...sections);
        category.append(heading, items);
        return category;
    }
    customFormatSection() {
        const section = document.createElement("section");
        section.className = "settings-section settings-section--format-builder";
        const heading = document.createElement("h3");
        heading.textContent = "Custom date pattern";
        const input = document.createElement("input");
        input.name = "customFormat";
        input.value = this.settings.customFormat;
        input.maxLength = 80;
        input.setAttribute("aria-label", "Custom date format pattern");
        const tokens = document.createElement("div");
        tokens.className = "settings-options";
        for (const token of ["YYYY", "YY", "MMMM", "MMM", "MM", "M", "DD", "D", "dddd", "ddd", " / ", " - ", "."]) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "settings-option settings-token";
            button.dataset["token"] = token;
            button.textContent = token.trim() || "space";
            button.addEventListener("click", () => {
                const start = input.selectionStart ?? input.value.length;
                const end = input.selectionEnd ?? start;
                input.setRangeText(token, start, end, "end");
                input.dispatchEvent(new Event("input", { bubbles: true }));
                input.focus();
            });
            tokens.append(button);
        }
        section.append(heading, input, tokens);
        return section;
    }
    toggleSection() {
        const section = document.createElement("section");
        section.className = "settings-section";
        const heading = document.createElement("h3");
        heading.textContent = "Picker behavior";
        const list = document.createElement("div");
        list.className = "settings-options";
        const toggles = [
            ["keepOpenUntilSelection", "Keep open until selected", this.settings.keepOpenUntilSelection],
            ["alwaysOpen", "Always open", this.settings.alwaysOpen],
            ["scrollNavigation", "Scroll between months", this.settings.scrollNavigation],
            ["dragToSelectRange", "Drag to select range", this.settings.dragToSelectRange],
            ["doubleClickToSelectRange", "Double click range end", this.settings.doubleClickToSelectRange],
            ["allowInput", "Allow typed dates", this.settings.allowInput],
            ["showClearButton", "Show clear button", this.settings.showClearButton],
            ["required", "Required field", this.settings.required],
            ["enableShortcuts", "Show range shortcuts", this.settings.enableShortcuts],
        ];
        for (const [key, label, enabled] of toggles) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "settings-option";
            button.dataset["setting"] = "toggle";
            button.dataset["value"] = key;
            button.setAttribute("aria-pressed", String(enabled));
            button.textContent = label;
            list.append(button);
        }
        section.append(heading, list);
        return section;
    }
    formSection() {
        const section = document.createElement("section");
        section.className = "settings-section settings-section--form";
        const heading = document.createElement("h3");
        heading.textContent = "Form field name";
        const input = document.createElement("input");
        input.name = "inputName";
        input.value = this.settings.inputName;
        input.maxLength = 80;
        input.placeholder = "date";
        input.setAttribute("aria-label", "Form field name");
        const secondaryHeading = document.createElement("h3");
        secondaryHeading.textContent = "Secondary form output";
        const enabled = document.createElement("button");
        enabled.type = "button";
        enabled.className = "settings-option";
        enabled.dataset["setting"] = "toggle";
        enabled.dataset["value"] = "secondaryInputEnabled";
        enabled.setAttribute("aria-pressed", String(this.settings.secondaryInputEnabled));
        enabled.textContent = "Enable second input";
        const secondaryName = document.createElement("input");
        secondaryName.name = "secondaryInputName";
        secondaryName.value = this.settings.secondaryInputName;
        secondaryName.maxLength = 80;
        secondaryName.placeholder = "formattedDate";
        secondaryName.setAttribute("aria-label", "Secondary form field name");
        section.append(heading, input, secondaryHeading, enabled, secondaryName);
        return section;
    }
    secondaryOutputSection() {
        const section = document.createElement("section");
        section.className = "settings-section settings-section--secondary-output";
        const formats = this.choiceSection("Secondary form output format", "secondaryOutputFormat", this.settings.secondaryOutputFormat, dateFormats);
        const heading = document.createElement("h3");
        heading.textContent = "Secondary custom pattern";
        const input = document.createElement("input");
        input.name = "secondaryCustomFormat";
        input.value = this.settings.secondaryCustomFormat;
        input.maxLength = 80;
        input.setAttribute("aria-label", "Secondary custom date format pattern");
        section.append(formats, heading, input);
        return section;
    }
    rangeBehaviorSection() {
        const section = this.choiceSection("Disabled dates inside a range", "disabledRangePolicy", this.settings.disabledRangePolicy, [
            { value: "all-days", label: "Require every day", detail: "Reject ranges crossing disabled days" },
            { value: "endpoints", label: "Endpoints only", detail: "Allow disabled days inside" },
        ]);
        section.classList.add("settings-section--range-policy");
        return section;
    }
    shortcutsSection() {
        const section = document.createElement("section");
        section.className = "settings-section";
        const heading = document.createElement("h3");
        heading.textContent = "Available range shortcuts";
        const list = document.createElement("div");
        list.className = "settings-options";
        const shortcuts = [
            { value: "this-week", label: "This week" }, { value: "last-30-days", label: "Last 30 days" },
        ];
        for (const shortcut of shortcuts) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "settings-option";
            button.dataset["setting"] = "shortcut";
            button.dataset["value"] = shortcut.value;
            button.setAttribute("aria-pressed", String(this.settings.rangeShortcuts.includes(shortcut.value)));
            button.textContent = shortcut.label;
            list.append(button);
        }
        section.append(heading, list);
        return section;
    }
    availabilitySection() {
        const section = document.createElement("section");
        section.className = "settings-section settings-section--availability";
        const heading = document.createElement("h3");
        heading.textContent = "Date availability rules";
        const playground = document.createElement("div");
        playground.className = "settings-rule-playground";
        const description = document.createElement("p");
        description.textContent = "Add allow or block rules. Rules combine using the selected match mode.";
        const combination = this.ruleSelect("combination", this.settings.availability.ruleCombination ?? "all", [
            ["all", "All rules match"], ["any", "Any rule matches"],
        ]);
        combination.dataset["field"] = "combination";
        const rules = this.settings.availability.rules ?? [];
        rules.forEach((rule, index) => playground.append(this.availabilityRuleRow(rule, index)));
        const actions = document.createElement("div");
        actions.className = "settings-options";
        const add = document.createElement("button");
        add.type = "button";
        add.className = "settings-option";
        add.dataset["setting"] = "availability-rule";
        add.dataset["value"] = "add";
        add.textContent = "Add rule";
        const clear = document.createElement("button");
        clear.type = "button";
        clear.className = "settings-option";
        clear.dataset["setting"] = "availability-rule";
        clear.dataset["value"] = "clear";
        clear.textContent = "Clear rules";
        actions.append(add, clear);
        playground.append(description, combination, actions);
        const range = document.createElement("div");
        range.className = "settings-range-pickers";
        const min = document.createElement("div");
        const max = document.createElement("div");
        const minLabel = document.createElement("span");
        minLabel.textContent = "Minimum date";
        const minMount = document.createElement("div");
        minMount.dataset["rangeMin"] = "true";
        const minClear = document.createElement("button");
        minClear.type = "button";
        minClear.dataset["setting"] = "clear-boundary";
        minClear.dataset["value"] = "min";
        minClear.textContent = "Clear";
        const maxLabel = document.createElement("span");
        maxLabel.textContent = "Maximum date";
        const maxMount = document.createElement("div");
        maxMount.dataset["rangeMax"] = "true";
        const maxClear = document.createElement("button");
        maxClear.type = "button";
        maxClear.dataset["setting"] = "clear-boundary";
        maxClear.dataset["value"] = "max";
        maxClear.textContent = "Clear";
        min.append(minLabel, minMount, minClear);
        max.append(maxLabel, maxMount, maxClear);
        range.append(min, max);
        section.append(heading, playground, range);
        return section;
    }
    availabilityRuleRow(rule, index) {
        const row = document.createElement("div");
        row.className = "settings-rule-row";
        const type = this.ruleSelect("type", rule.type, [["weekday", "Weekday"], ["day-of-month", "Day of month"]], index);
        const effect = this.ruleSelect("effect", rule.effect, [["block", "Block"], ["allow", "Allow"]], index);
        row.append(type, effect);
        if (rule.type === "weekday") {
            const weekdays = document.createElement("div");
            weekdays.className = "settings-weekdays";
            enUS.weekdays.forEach((day, dayIndex) => {
                if (!day)
                    return;
                const label = document.createElement("label");
                const input = document.createElement("input");
                input.type = "checkbox";
                input.checked = rule.weekdays.includes(dayIndex);
                input.value = String(dayIndex);
                input.dataset["setting"] = "availability-rule";
                input.dataset["field"] = "weekdays";
                input.dataset["index"] = String(index);
                label.append(input, document.createTextNode(day.short));
                weekdays.append(label);
            });
            row.append(weekdays);
        }
        else {
            const start = this.ruleNumber("startDay", rule.startDay, index);
            const end = this.ruleNumber("endDay", rule.endDay, index);
            row.append(start, document.createTextNode("to"), end);
        }
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "settings-option";
        remove.dataset["setting"] = "availability-rule";
        remove.dataset["value"] = "remove";
        remove.dataset["index"] = String(index);
        remove.textContent = "Remove";
        row.append(remove);
        return row;
    }
    ruleSelect(field, value, options, index) {
        const select = document.createElement("select");
        select.dataset["setting"] = "availability-rule";
        select.dataset["field"] = field;
        if (index !== undefined)
            select.dataset["index"] = String(index);
        for (const [optionValue, label] of options) {
            const option = document.createElement("option");
            option.value = optionValue;
            option.textContent = label;
            option.selected = optionValue === value;
            select.append(option);
        }
        return select;
    }
    ruleNumber(field, value, index) {
        const input = document.createElement("input");
        input.type = "number";
        input.min = "1";
        input.max = "31";
        input.value = String(value);
        input.dataset["setting"] = "availability-rule";
        input.dataset["field"] = field;
        input.dataset["index"] = String(index);
        return input;
    }
    mountRangePickers() {
        const minimum = this.container.querySelector("[data-range-min]");
        const maximum = this.container.querySelector("[data-range-max]");
        if (!minimum || !maximum)
            return;
        minimum.replaceChildren();
        maximum.replaceChildren();
        const minPicker = new ZurvanDatePicker(minimum, {
            ...(this.settings.availability.maxDate ? { availability: { maxDate: this.settings.availability.maxDate } } : {}),
            ...(this.settings.availability.minDate ? { initialDate: toDate(this.settings.availability.minDate) } : {}),
            onChange: (date) => this.updateAvailability({ ...this.settings.availability, minDate: fromDate(date) }),
        });
        const maxPicker = new ZurvanDatePicker(maximum, {
            ...(this.settings.availability.minDate ? { availability: { minDate: this.settings.availability.minDate } } : {}),
            ...(this.settings.availability.maxDate ? { initialDate: toDate(this.settings.availability.maxDate) } : {}),
            onChange: (date) => this.updateAvailability({ ...this.settings.availability, maxDate: fromDate(date) }),
        });
        this.rangePickers.push(minPicker, maxPicker);
    }
    updateAvailability(availability, refreshPanel = false) {
        this.settings = { ...this.settings, availability };
        this.onChange(this.settings);
        if (refreshPanel) {
            this.render();
            this.mountRangePickers();
            return;
        }
        const minDate = availability.minDate;
        const maxDate = availability.maxDate;
        this.rangePickers[0]?.updateSettings({ availability: maxDate ? { maxDate } : {} });
        this.rangePickers[1]?.updateSettings({ availability: minDate ? { minDate } : {} });
    }
    playgroundAvailability(rules, ruleCombination = this.settings.availability.ruleCombination ?? "all") {
        const { minDate, maxDate } = this.settings.availability;
        return {
            ...(minDate ? { minDate } : {}),
            ...(maxDate ? { maxDate } : {}),
            rules,
            ruleCombination,
        };
    }
    toggleSetting(key) {
        const enabled = !this.settings[key];
        const settings = { ...this.settings, [key]: enabled };
        if (enabled && key === "alwaysOpen")
            settings.keepOpenUntilSelection = false;
        if (enabled && key === "keepOpenUntilSelection")
            settings.alwaysOpen = false;
        this.update(settings);
    }
    choiceSection(title, setting, selected, choices) {
        const section = document.createElement("section");
        section.className = setting === "outputFormat" || setting === "secondaryOutputFormat" ? "settings-section settings-section--formats" : "settings-section";
        const heading = document.createElement("h3");
        heading.textContent = title;
        const list = document.createElement("div");
        list.className = "settings-options";
        list.setAttribute("role", "group");
        list.setAttribute("aria-label", title);
        for (const choice of choices) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "settings-option";
            button.dataset["setting"] = setting;
            button.dataset["value"] = choice.value;
            button.setAttribute("aria-pressed", String(choice.value === selected));
            const label = document.createElement("span");
            label.textContent = choice.label;
            button.append(label);
            if (choice.detail) {
                const detail = document.createElement("small");
                detail.textContent = choice.detail;
                button.append(detail);
            }
            list.append(button);
        }
        section.append(heading, list);
        return section;
    }
    weekStartSection() {
        const section = document.createElement("section");
        section.className = "settings-section";
        const heading = document.createElement("h3");
        heading.textContent = "First day of week";
        const list = document.createElement("div");
        list.className = "settings-weekdays";
        list.setAttribute("role", "group");
        list.setAttribute("aria-label", "First day of week");
        for (let weekday = 0; weekday < enUS.weekdays.length; weekday += 1) {
            const name = enUS.weekdays[weekday];
            if (!name)
                continue;
            const button = document.createElement("button");
            button.type = "button";
            button.className = "settings-weekday";
            button.textContent = name.short;
            button.dataset["setting"] = "weekStartsOn";
            button.dataset["value"] = String(weekday);
            button.setAttribute("aria-label", name.long);
            button.setAttribute("aria-pressed", String(this.settings.weekStartsOn === weekday));
            list.append(button);
        }
        section.append(heading, list);
        return section;
    }
    highlightedWeekdaySection() {
        const section = document.createElement("section");
        section.className = "settings-section";
        const heading = document.createElement("h3");
        heading.textContent = "Highlighted weekday";
        const list = document.createElement("div");
        list.className = "settings-weekdays";
        list.setAttribute("role", "group");
        list.setAttribute("aria-label", "Highlighted weekday");
        enUS.weekdays.forEach((name, day) => {
            if (!name)
                return;
            const button = document.createElement("button");
            button.type = "button";
            button.className = "settings-weekday";
            button.textContent = name.short;
            button.dataset["setting"] = "highlightedWeekday";
            button.dataset["value"] = String(day);
            button.setAttribute("aria-label", name.long);
            button.setAttribute("aria-pressed", String(this.settings.highlightedWeekday === day));
            list.append(button);
        });
        section.append(heading, list);
        return section;
    }
}
//# sourceMappingURL=settings-panel.js.map