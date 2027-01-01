# robosouth-ui rules for the AI

This is a shared component library (@robosouth/ui), not an app. Several apps import it. Follow every rule below when adding a piece.

## Where pieces go
- Sign-in pieces live in src and are exported from src/index.ts.
- The website editor screen lives in src/editor; the website editor's blocks, picture picker and site header config live in src/blocks (exported as ./blocks).
- App frame, pages, tables, forms and admin pieces live in src/frame and are exported from src/frame/index.ts.
- Screens for the shared app access service (subscription screen, plan list, launch pop-ups) live in src/access (./access).
- In-app editing pieces live in their own entry points so apps that do not use them never need their extra components: small page helpers (client-side table, Add/Edit dialog, date picker, drop-down, cell helpers, polling, id) in src/kit (./kit); the editable grouped menu, Menu Settings page and settings store (saved through an app-supplied adapter, never the browser) in src/menu (./menu); the in-app block page builder in src/page-builder (./page-builder).
- The owner's Print screen is src/editor/PrintPage.tsx (./print): shipping labels and the customer list, reusing the blocks' own views. Owner tools live inside the editor, not on public pages.
- Reports and the activity log are switched on per site and have their own entries: screens src/editor/ReportsPage.tsx (./reports) and LogsPage.tsx (./logs), browser logging in src/activity (./activity, ./activity-cart; it may keep its random visitor id in the browser), server entry points src/reports.js (./reports-server) and src/activityLog.js (./activity-log), plain JavaScript with a .d.ts.
- Inventory counts are switched on per site: src/stock.js (./stock-server) plus the `stock` option of the automation entry point, plain JavaScript with a .d.ts.
- Export every new piece (and its exported types) from the matching index.ts.
- Write TypeScript only: one .tsx file per piece, named after the exported component. Hooks may be .ts.
- Only exceptions: src/accounts.js and src/apple.js (each with a .d.ts beside it) stay plain JavaScript because app servers running in plain Node import it.
- Start each file with a header comment in the existing style: what the piece is, how it behaves on phone and desktop, and which shadcn components it uses.
- Do not change any existing piece unless asked.

## Components
- Import UI components through the apps' alias, for example `import { Button } from '@/components/ui/button'`. Each app supplies its own stock copy.
- Use only stock shadcn components (Button, Input, Separator, Card, Sheet, Select, Badge, Avatar, Tooltip, Table, Pagination, and so on).
- If a component is missing, install it only with `npx shadcn@latest add <name>`. Second choice only: `npx shadcn@latest add @reui/<name>`.
- Never hand-write a component, edit an installed one, or build a substitute to imitate one.
- If neither shadcn nor ReUI has it, stop and say so.
- Name any new shadcn component a piece needs in its header comment so the apps know to install it.

- The preview app (preview/) must use the same shadcn style as the apps (currently base-nova, copied from the apps' components.json), and its components are installed only with the official shadcn command. If the apps' style changes, update preview/components.json to match.

## Colors
- Use only shadcn theme variables through semantic classes: bg-background, bg-card, text-muted-foreground, bg-primary, border, text-destructive, bg-sidebar, and so on.
- Never hard-code colors: no hex, no rgb, no palette classes such as bg-green-600, no inline color styles.
- Never add CSS files or custom variables (the one exception is src/site-theme.css above).
- The only exceptions are the official Apple, Google and Facebook brand buttons in src/SignInButtons.tsx, and the website template blocks in src/blocks/siteBlocks.tsx, src/blocks/ContactForm.tsx, src/blocks/EmbeddedForm.tsx, src/blocks/Share.tsx, src/blocks/Albums.tsx, src/blocks/Videos.tsx, src/blocks/UpdatesLog.tsx and the sample in src/blocks/siteTheme.tsx. They draw the template websites' own look (font-header, brand-gold, theme-text, theme-muted, theme-card, theme-ink) and read only the site's own theme variables (the --theme-* variables set by SiteTheme from the site's saved site colors, mapped to those class names by src/site-theme.css, which each site imports once). The blocks have no fixed palette: no stone, neutral, white, black or red classes; the site owner picks the colors in the editor.

## Props only
- A piece takes props and callbacks. No data fetching, no storage, no app-specific logic.
- Do not import a routing library. Navigation is a callback prop, like onNavigate in AppSidebar.
- Wording comes from props.

## Phone and desktop
- Every piece must work on a phone and on desktop.
- If a piece changes layout by screen width, keep both layouts inside one exported component, as AppSidebar does with MobileIconStrip.

## Visible text
- Text the customer sees is plain language for the customer.
- Never put file names, paths, code terms, TODO or developer notes in rendered text. Put notes in code comments, never inside JSX text.
- Never invent statistics, claims or marketing copy.

## Long lists
- Any list that can grow long gets a search box above it (stock Input, outside the list) and the shared TablePager footer, 25 per page by default. See DataTable.tsx and CardList.tsx.

## Pushing
- Never push to main.
- Push each batch of work to a new branch in this same repo (origin) with a short name that describes the work.
- Never reuse a branch name that already exists on the remote. Check with `git ls-remote --heads origin <name>` first.
- Tell the person the branch name after pushing.

## Before you finish
- This repo has no type-check script, tsconfig or installed dependencies. Re-read your code carefully for type errors instead, and say in your report that no type check was run.
- Never put a key, token or password in any file.
