import type {Locale} from './index'

const locale: Locale = {
    locale: 'en-US',
    UserSelect: {
        all: 'All {name}',
    },
    AttachmentUpload: {
        draggerTitle: 'Click or drag files to this area to upload',
        draggerSubTitle: 'Up to {maxCount} files, {count} uploaded',
        deleteConfirmTitle: 'Delete confirmation',
        deleteConfirmSingle: 'Delete this item?',
        videoUnsupported: 'Your browser does not support video playback.',
    },
    Crud: {
        search: 'Search',
        reset: 'Reset',
        save: 'Save',
        basicInformation: 'Basic information',
        stale: {
            deletedTitle: 'This page is no longer valid',
            deletedContent:
                'This record could not be found. It may have been deleted elsewhere. Please open it again from the list.',
            modifiedTitle: 'This record has been modified',
            modifiedContent:
                'The server version has changed. You can use the server version (your changes will be lost) or keep your own changes and continue editing.',
            useRemote: 'Use server version',
            keepMine: 'Keep my changes',
        },
        clear: 'Clear',
        add: 'Add',
        edit: 'Edit',
        detail: 'Detail',
        action: 'Action',
        deleteText: 'Delete',
        deleteSelected: 'Delete {count} selected',
        deleteConfirmTitle: 'Delete confirmation',
        deleteConfirmSingle: 'Are you sure to delete this record?',
        deleteConfirmBatch: 'Are you sure to delete the {count} selected records?',
        /** Operation-trace (audit) block; wording copied 1:1 from the host's old copy. */
        operationTrace: {
            data: 'Operation data',
            title: 'Operation history',
            auditType: 'Audit type',
            target: 'Audit target',
            time: 'Operation time',
            principal: 'Operator account',
            type: 'Operation type',
            traceId: 'Related business ID',
            remark: 'Remark',
        },
    },
    ConfigProviderSetting: {
        lang: 'Language',
        open: 'On',
        close: 'Off',
        defaultText: 'Default',
        theme: {text: 'Theme', system: 'System', dark: 'Dark', light: 'Light'},
        compact: 'Compact',
        componentSize: 'Default component size',
        wireframe: 'Wireframe',
        tabs: {color: 'Color', size: 'Size', style: 'Style', other: 'Other'},
        size: {
            common: 'Common size',
            large: 'Large',
            middle: 'Middle',
            small: 'Small',
            lg: 'Large',
            md: 'Medium',
            sm: 'Small',
            xl: 'Extra large',
            xs: 'Extra small',
            xxl: 'Huge',
            xxs: 'Tiny',
        },
        color: {
            text: 'Colors',
            prepare: 'Preset colors',
            colorPrimary: 'Brand color',
            colorSuccess: 'Success color',
            colorError: 'Error color',
            colorWarning: 'Warning color',
            other: {
                blue: 'Blue',
                purple: 'Purple',
                cyan: 'Cyan',
                red: 'Red',
                orange: 'Orange',
                yellow: 'Yellow',
                green: 'Green',
                magenta: 'Magenta',
                pink: 'Pink',
                volcano: 'Volcano',
                geekblue: 'Geek blue',
                lime: 'Lime',
                gold: 'Gold',
            },
            active: {
                title: 'Active',
                subTitle:
                    'In this color ramp, used for selected or pressed emphasis on dark or high-contrast surfaces.',
            },
            bg: {
                title: 'Soft background',
                subTitle:
                    'Light tint in the same palette, often for weaker hierarchy or low-emphasis selection.',
            },
            bgHover: {
                title: 'Soft background (hover)',
                subTitle: 'Hover color paired with the soft background for interactive feedback.',
            },
            border: {
                title: 'Border',
                subTitle: 'Outline color in this ramp for sliders, inputs, and similar strokes.',
            },
            borderHover: {
                title: 'Border (hover)',
                subTitle: 'Border color on hover for buttons, sliders, and similar outlines.',
            },
            hover: {
                title: 'Hover',
                subTitle:
                    'General hover accent in this ramp for surfaces or icons (not dedicated text color).',
            },
            colorText: {
                title: 'Text color',
                subTitle: 'Primary color for body text, secondary copy, and icons in this ramp.',
            },
            colorTextActive: {
                title: 'Text (active)',
                subTitle: 'Text or link color when active or selected.',
            },
            colorTextHover: {
                title: 'Text (hover)',
                subTitle: 'Text or link color on hover.',
            },
        },
        border: {
            radius: 'Border radius',
            shadow: 'Box shadow',
            shadowSecondary: 'Secondary shadow',
            shadowTertiary: 'Tertiary shadow',
        },
        font: {text: 'Font size', heading: 'Heading {number} size'},
        lineHeight: {text: 'Line height', heading: 'Heading {number} line height'},
        margin: 'Margin',
        padding: 'Padding',
        transparency: {text: 'Opacity', loading: 'Loading opacity', image: 'Image opacity'},
    },
}

export default locale
