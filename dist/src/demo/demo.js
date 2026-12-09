import { ZurvanDatePicker } from "../index.js";
import { DatePickerSettingsPanel } from "./settings-panel.js";
const mount = document.querySelector("#zurvan-date-picker");
const controls = document.querySelector("#zurvan-settings");
if (mount && controls) {
    const settings = {
        weekStartsOn: 0,
        highlightedWeekday: 5,
        direction: "ltr",
        layout: "horizontal",
        outputFormat: "localized",
        customFormat: "MMMM D, YYYY",
        density: "comfortable",
        animation: "performance",
        displayMode: "popover",
        selectionMode: "single",
        availability: {},
        keepOpenUntilSelection: false,
        alwaysOpen: false,
        scrollNavigation: true,
        dragToSelectRange: false,
        doubleClickToSelectRange: false,
        allowInput: true,
        showClearButton: true,
        inputName: "",
        secondaryInputEnabled: false,
        secondaryInputName: "",
        secondaryOutputFormat: "iso",
        secondaryCustomFormat: "YYYY-MM-DD",
        required: false,
        disabledRangePolicy: "all-days",
        enableShortcuts: false,
        rangeShortcuts: [],
    };
    const picker = new ZurvanDatePicker(mount, settings);
    new DatePickerSettingsPanel(controls, settings, (next) => picker.updateSettings(next));
}
//# sourceMappingURL=demo.js.map