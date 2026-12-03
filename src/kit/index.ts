// Small shared helpers for app pages: a client-side table with instant search, an Add/Edit dialog, a date picker, a
// simple drop-down, table cell helpers, a polling hook and an id helper. Imported as '@robosouth/ui/kit' (separate
// from the frame so an app that does not use these never needs their shadcn components). Shadcn components the app
// needs for everything here: badge, button, calendar, dialog, input, pagination, popover, select, table.
export { newId } from './newId';
export { usePolling, isRateLimit } from './usePolling';
export type { PollingOptions } from './usePolling';
export { CELL, dash, StatusPill } from './cells';
export type { PillTone } from './cells';
export { Choice } from './Choice';
export type { ChoiceOption } from './Choice';
export { DateField } from './DateField';
export { AddEditDialog } from './AddEditDialog';
export type { AddEditDialogProps, FieldDef, FormValues } from './AddEditDialog';
export { useLocalPagination, PAGE_SIZES } from './useLocalPagination';
export { LocalDataTable } from './LocalDataTable';
export type { LocalColumn, LocalDataTableProps } from './LocalDataTable';
