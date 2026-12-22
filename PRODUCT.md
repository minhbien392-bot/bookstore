# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary customers (Vietnamese book buyers):** Readers browsing by title, ISBN, category, author, publisher, price range, and verified reader rating; managing a shopping cart with voucher discounts; placing orders; tracking fulfillment status; and leaving verified reviews after receiving completed orders.
- **Store administrators (`ADMIN` role):** Operators managing the book catalog (including quick-adding authors, publishers, and categories), uploading book covers, creating/toggling promotional vouchers, monitoring low-stock inventory, and advancing order fulfillment states.

## Product Purpose

HiHIBookstore is a full-stack Vietnamese online bookstore e-commerce platform connecting readers to a curated book catalog backed by SQL Server (`HiHiStore`) and Prisma ORM. Success means customers can discover books quickly through multi-criteria filtering, place orders safely without inventory overselling, apply valid vouchers transparently, track order state transitions, and write verified reviews—while store admins can maintain inventory and process orders smoothly.

## Positioning

Unlike generic e-commerce demos, HiHIBookstore enforces four strict transactional bookstore rules in the backend:
1. Multi-criteria book search and filtering across `Title`, `ISBN`, `AuthorId`, `CategoryId`, `PublisherId`, price bounds, minimum rating, and sorting.
2. Atomic SQL Server transaction stock deduction (`Stock >= qty`) to prevent negative inventory, with automatic stock and voucher usage restoration when a `PENDING` order is cancelled.
3. Validated vouchers (`PERCENT` with `MaxDiscount` cap or `FIXED`) and strictly verified reviews (only users with a `COMPLETED` order containing the book can review it, auto-recalculating `AvgRating` and `ReviewCount`).
4. A strict order state machine (`PENDING -> SHIPPING -> COMPLETED` or `PENDING -> CANCELLED`) paired with asynchronous confirmation email dispatch.

## Operating Context

- **Language & locale:** Vietnamese (`lang="vi"`), currency formatted in integer VNĐ (`₫`).
- **Storefront browsing & shopping:** Desktop and mobile web browsers on port `5173` communicating with the Express API on port `5000`.
- **Admin back-office:** Browser-based catalog, voucher, and order operations console requiring `ADMIN` role JWT authentication, including inline quick-creation of authors/publishers/categories during book creation and direct image cover upload to Cloudinary.
- **Inferred from brief:** Customers expect an approachable, warm, contemporary bookstore browsing experience rather than a bare template, with clear separation between homepage discovery (`/`) and dedicated multi-criteria catalog browsing (`/books`).

## Capabilities and Constraints

- **Database lock:** Existing SQL Server database `HiHiStore` with PascalCase tables and columns (`Users`, `Authors`, `Publishers`, `Categories`, `Books`, `Vouchers`, `Orders`, `OrderItems`, `Reviews`). Database schema modifications, migrations, or resets are strictly prohibited.
- **Authentication & State:** JWT bearer auth (`hihi_token`), persisted Zustand stores (`useAuthStore` under `hihi_auth`, `useCartStore` under `hihi_cart`), and centralized toast notifications (`useToastStore`).
- **Media upload:** Admin book cover upload via `POST /api/upload/book-cover` (JPG, PNG, WEBP up to 5MB stored via Cloudinary), plus manual URL fallback.
- **API surface:** `GET /api/books` already supports `search`, `categoryId`, `authorId`, `publisherId`, `minPrice`, `maxPrice`, `minRating`, `sortBy`, `page`, and `limit`.
- **Frontend stack:** React 19 (Vite), Tailwind CSS v4, daisyUI v5, Lucide React, Axios, Zustand, React Router DOM v7.

## Brand Commitments

- **Name:** HiHIBookstore (also referenced in existing header/API text as HiHiBookstore; customer-facing UI standardizes on `HiHIBookstore` — *inferred from brief*).
- **Tone of voice:** Warm, trustworthy, clear Vietnamese tailored to book lovers and practical store operators; transparent status and error messaging with actionable recovery.
- **Visual posture (inferred from brief):** Warm, contemporary bookstore atmosphere with sharp Vietnamese typography, avoiding generic starter-template styling while keeping admin operations high-clarity and restrained.

## Evidence on Hand

- Existing backend API (`backend/src/`) implementing auth, books, authors, publishers, categories, vouchers, orders, reviews, and Cloudinary uploads.
- Existing frontend routes (`frontend/src/`) covering `/`, `/books/:id`, `/cart`, `/orders`, `/login`, `/register`, and `/admin/*`.
- No pre-existing marketing photography or custom book cover illustrations are bundled in `frontend/public`; product imagery relies on real `Books.CoverUrl` assets from the API/Cloudinary with structured typographic fallback covers (`BookCover`).

## Product Principles

1. **Discovery without clutter:** Keep the homepage focused on editorial curation, category entry points, and featured shelves; house heavy multi-criteria filtering on `/books` with URL query-param synchronization.
2. **Trust through real state:** Surface real stock counts, verified-purchase review eligibility rules, transparent voucher discount math, and clear order lifecycle progress rather than fabricated claims.
3. **Preserve operator velocity:** Keep inline `+ Thêm nhanh` catalog creation and drag-and-drop Cloudinary cover preview fast and uninterrupted inside the admin workflow.
4. **Resilient feedback:** Every async view provides layout-stable loading skeletons, helpful empty states with recovery actions, and clear inline/toast error messages.

## Accessibility & Inclusion

- Vietnamese diacritic legibility across all weights and screen sizes.
- Keyboard-navigable controls, visible focus indicators, semantic landmarks, accessible dialog/modal focus handling, minimum AA contrast (`>= 4.5:1` body text, `>= 3:1` large text/controls), and `prefers-reduced-motion` support.
- Non-color-only status indicators (pairing icons and explicit status labels for stock levels and order states).
