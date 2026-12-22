---
name: HiHIBookstore
description: Warm editorial Vietnamese online bookstore pairing deep bookcloth forest green with unbleached linen paper, terracotta accents, and crisp Vietnamese typography.
colors:
  primary: "#1b4d3e"
  primary-deep: "#143b2f"
  primary-soft: "#e7f0ec"
  secondary: "#b84a27"
  secondary-deep: "#9a3b1d"
  accent: "#c87d1a"
  neutral-canvas: "#f6f2e9"
  neutral-card: "#fffefa"
  neutral-muted: "#ebe4d6"
  neutral-border: "#dfd5c4"
  ink-primary: "#1c1917"
  ink-secondary: "#5e574e"
  status-success: "#15803d"
  status-info: "#0e7490"
  status-warning: "#d97706"
  status-error: "#b91c1c"
typography:
  display:
    fontFamily: "Bricolage Grotesque, Be Vietnam Pro, sans-serif"
    fontSize: "3.25rem"
    fontWeight: 800
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  heading:
    fontFamily: "Bricolage Grotesque, Be Vietnam Pro, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0em"
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "22px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.neutral-card}"
    rounded: "{rounded.md}"
    padding: "10px 20px"
  button-primary-hover:
    backgroundColor: "{colors.primary-deep}"
  button-cta:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.neutral-card}"
    rounded: "{rounded.md}"
    padding: "12px 24px"
  button-cta-hover:
    backgroundColor: "{colors.secondary-deep}"
  book-card:
    backgroundColor: "{colors.neutral-card}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.lg}"
    padding: "16px"
---

# Design System: HiHIBookstore

## Overview
**Creative North Star: "The Contemporary Linen Shelf"**

HiHIBookstore pairs the tactile warmth of a sunlit Vietnamese independent bookshop with the structural precision of an inventory-safe e-commerce catalog. Rather than defaulting to generic SaaS blues or cliché cream-and-serif templates, the system grounds every storefront and back-office surface in unbleached linen (`#F6F2E9`), crisp ivory cards (`#FFFEFA`), deep bookcloth forest (`#1B4D3E`), and bookmark terracotta (`#B84A27`).

Customer-facing discovery surfaces (`HomePage`, `BooksPage`, `BookDetailPage`) lean editorial and inviting with spacious shelf grids and `2:3` book-jacket proportions. Operational surfaces (`AdminLayout`, `CartCheckoutPage`, `MyOrdersPage`) shift cleanly into disciplined, scan-first utility with tabular numerals, explicit state pills, and predictable controls.

**Key Characteristics:**
- Warm unbleached linen canvas paired with deep bookcloth forest and terracotta accents.
- Native Vietnamese diacritic clarity powered by `Be Vietnam Pro` body typography and `Bricolage Grotesque` display headings.
- Strict `2:3` aspect ratio discipline for every book cover across cards, detail pages, cart rows, and admin tables.
- Non-color-only state vocabulary pairing semantic icons with explicit status text for stock levels and order lifecycles.

## Colors
The palette balances high-contrast reading legibility against warm archival surfaces, keeping bright terracotta strictly reserved for high-intent actions and prices.

### Primary
- **Bookcloth Forest** (`#1B4D3E`): Brand anchor used for the homepage hero canvas, primary actions, active admin navigation, and verified category accents. Hover darkens to Deep Pine (`#143B2F`), paired with `#FAF7F0` text.
- **Misty Pine Tint** (`#E7F0EC`): Subtle container surface for category badges, active navigation highlights, and verified-review callouts.

### Secondary
- **Bookmark Terracotta** (`#B84A27`): Reserved for primary hero conversion CTAs, Buy Now actions, and book prices so price and purchase intent stand out immediately without decorating passive chrome. Hover deepens to `#9A3B1D`.
- **Reading Gold** (`#C87D1A` / `#E09F2D`): Used strictly for rating stars and spotlight accents on dark bookcloth surfaces (`#F5C16C`).

### Neutral
- **Unbleached Linen** (`#F6F2E9`): Page canvas across storefront and admin workspaces.
- **Parchment Ivory** (`#FFFEFA`): Elevated card, modal, and table container background (`--color-base-100`).
- **Warm Stone** (`#EBE4D6`) & **Hairline Rule** (`#DFD5C4`): Tonal inset panels and crisp `1px` structural borders.
- **Espresso Charcoal** (`#1C1917`) & **Muted Umber** (`#5E574E`): Primary and secondary ink meeting WCAG AA contrast across all light surfaces.

### Named Rules
**The Earned Accent Rule.** Never spend Bookmark Terracotta (`#B84A27`) on passive containers, borders, or informational badges; keep it anchored to pricing, active cart badge counts, and purchase CTAs.

## Typography
**Display / Body / Mono Fonts:** `Bricolage Grotesque` for editorial display headings, `Be Vietnam Pro` for all Vietnamese body prose and UI controls, and `JetBrains Mono` strictly for ISBN codes, voucher codes, and `#ID` references.

### Hierarchy
- **Display** (800, `3.25rem` max, line-height `1.08`, tracking `-0.025em`): Homepage hero headline with balanced wrapping.
- **Heading** (700, `1.5rem–1.875rem`, line-height `1.2`, tracking `-0.015em`): Section shelf headers, product titles, and page titles.
- **Body** (400–500, `1rem`, line-height `1.6`, max measure `68ch`): Book descriptions, review comments, and form guidance.
- **Label & Data** (500–600, `0.75rem–0.875rem`, `tabular-nums`): Metadata rows, price totals, stock counts, and admin data table cells.

## Layout
- Storefront container capped at `max-w-7xl` (`1280px`) with responsive horizontal gutters (`16px` mobile, `24px` tablet/desktop) and sticky header clearance (`--hh-header-height: 4.25rem`).
- **HomePage (`/`):** Editorial Hero Banner (`12-col` split) → Featured Categories (`2/3/4/6-col` tiles) → New Arrivals & Top Rated Shelves (`1/2/4-col` grids) → Storefront Trust Bar. No heavy filter sidebar on the homepage.
- **BooksPage (`/books`):** `3:9` desktop grid (sticky `3-col` filter sidebar + `9-col` results grid) collapsing cleanly to a slide-over filter drawer on `< lg` screens.
- **Admin Dashboard (`/admin/*`):** `3:9` app shell (fixed desktop left sidebar + top context bar + operational tables), collapsing to a drawer on mobile.

## Elevation & Depth
Surfaces rely primarily on `1px solid #DFD5C4` hairline borders and tonal paper layering (`#F6F2E9` canvas vs `#FFFEFA` cards vs `#EBE4D6` inset boxes), reserving soft warm-charcoal shadows (`0 2px 10px -2px rgb(28 25 23 / 0.06)`) for interactive cards and elevated book jackets (`6px 10px 24px -6px rgb(20 59 47 / 0.28)`).

**The No-Border-Bar Rule.** Status summaries and KPI cards use rounded containers with icon badges and full borders, never single-side accent stripes.

## Shapes
- **Book Jackets (`BookCover`):** Strict `aspect-[2/3]` ratio with soft `8px–16px` corners and spine-crease fallback when `CoverUrl` is unavailable.
- **Containers & Modals:** `16px` (`--radius-box`) card radius; `10px–12px` (`--radius-field`) radius for buttons, inputs, and selects; `9999px` pill radius reserved strictly for compact status badges and active filter chips.

## Components
- **BookCard:** `aspect-[2/3]` cover with clickable link to `/books/:id`, top-right icon+text stock pill, category chip linking to `/books?categoryId=...`, 2-line title link, author, `StarRating`, VNĐ price (`tabular-nums`), and quick Add-to-Cart button.
- **Navbar:** Sticky translucent parchment bar (`h-[4.25rem]`) with `BrandLogo`, `Trang chủ` (`/`), `Sản phẩm` (`/books`), search bar routing to `/books?search=...`, Cart icon with live count badge, and Account/Admin dropdown + mobile drawer.
- **OrderProgressBar:** 3-step horizontal lifecycle tracker (`PENDING -> SHIPPING -> COMPLETED`) plus explicit `CANCELLED` restoration notice on `MyOrdersPage`.
- **SearchableCatalogSelect & BookCoverUpload (Admin):** Inline searchable combobox with `+ Thêm nhanh` creation panel and drag-and-drop Cloudinary upload with `2:3` cover preview and manual URL fallback.

## Do's and Don'ts
### Do:
- **Do** enforce `aspect-[2/3]` on every book cover frame and reset image error state when `src` changes.
- **Do** synchronize all `/books` filter criteria (`search`, `categoryId`, `authorId`, `publisherId`, `minPrice`, `maxPrice`, `minRating`, `sortBy`, `page`) with URL query parameters via `useSearchParams`.
- **Do** pair every status color (stock levels, order states, voucher active flags) with an icon and explicit text label.
- **Do** format every VNĐ currency amount, stock number, and table quantity with `tabular-nums`.

### Don't:
- **Don't** place heavy multi-criteria filter sidebars on `HomePage`; keep full filtering dedicated to `/books`.
- **Don't** place kickers/eyebrows, section numbers, or gradient text treatments on headings.
- **Don't** use `JetBrains Mono` for prose or decoration; reserve it exclusively for ISBNs, voucher codes, and `#ID` numbers.
- **Don't** modify or bypass `useAuthStore`, `useCartStore`, `+ Thêm nhanh`, or Cloudinary upload flows.
