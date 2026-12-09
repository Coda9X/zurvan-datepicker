import type { DatePickerSettings } from "../core/types.js";
export declare class DatePickerSettingsPanel {
    private readonly container;
    private readonly onChange;
    private settings;
    private readonly rangePickers;
    constructor(container: HTMLElement, settings: DatePickerSettings, onChange: (settings: DatePickerSettings) => void);
    destroy(): void;
    private readonly handleClick;
    private readonly handleInput;
    private readonly handleChange;
    private update;
    private render;
    private category;
    private customFormatSection;
    private toggleSection;
    private formSection;
    private secondaryOutputSection;
    private rangeBehaviorSection;
    private shortcutsSection;
    private availabilitySection;
    private availabilityRuleRow;
    private ruleSelect;
    private ruleNumber;
    private mountRangePickers;
    private updateAvailability;
    private playgroundAvailability;
    private toggleSetting;
    private choiceSection;
    private weekStartSection;
    private highlightedWeekdaySection;
}
//# sourceMappingURL=settings-panel.d.ts.map