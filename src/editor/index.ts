// The shared website editor screen (/edit on each website): the page list and the Puck visual editor. Imported as
// '@robosouth/ui/editor'. Kept in its own folder, apart from the frame entry, because it needs @puckeditor/core, which an
// app without a website editor does not install. Each website passes its own Puck blocks, title bar config and server calls.
export { EditorShell } from './EditorShell';
export { EditorPageList } from './EditorPageList';
export type { EditorPageSummary, SiteFeatures, PageAccess } from './EditorPageList';
export { PuckEditor } from './PuckEditor';
export { FlyerUploadForm } from './FlyerUploadForm';
export type { FlyerUpload } from './FlyerUploadForm';
export { MediaLibraryEditor } from './MediaLibraryEditor';
export { TablePager } from '../frame/TablePager';
export { FlyerList } from './FlyerList';
export type { FlyerSummary } from './FlyerList';
export { AutomationEditor } from './AutomationEditor';
export type { AutomationAdapter, AutomationKeyInfo } from './AutomationEditor';
export { ProductsEditor } from './ProductsEditor';
export type { ProductItem, ProductChoice, ProductInput, ProductsAdapter, QuickProductInput } from './ProductsEditor';
export { OrdersPage } from './OrdersPage';
export type { OrderItem, OrdersAdapter, NewOrder, OrderProduct } from './OrdersPage';
