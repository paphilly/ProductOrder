# React/Vite UI migration

This is an isolated replacement UI project. It does not replace the Spring Boot static UI until the screens are migrated and verified. During development Vite proxies API requests to `http://127.0.0.1:8083`; set `KONARK_API_TARGET` to override that target. Production can build this project and serve `dist/` separately (for example with Caddy) while proxying API paths to the existing Java service.

## Existing UI tree and migration map

```text
Application shell
├── Login
│   ├── Username/password form
│   ├── JWT login + user details bootstrap
│   └── Session restore / sign out
├── Shared authenticated shell
│   ├── Brand/home action
│   ├── Permission-based page navigation
│   ├── User menu
│   │   ├── User administration dialog (admin only)
│   │   ├── Help dialog
│   │   └── Sign out
│   └── Footer
├── Order Placement (main migration; largest workflow)
│   ├── Store selector
│   ├── All-products and store-inventory toggles
│   ├── Vendor selector + saved drafts
│   ├── Department/category filters + product search
│   ├── Product table (case units, price, order qty, recent orders, inventory)
│   ├── Vendor reference table
│   ├── Sales history panel
│   ├── Inventory lookup panel
│   ├── Draft autosave / restore / recovery
│   ├── Review order and submit
│   └── PDF download
├── Accounts Payable
│   ├── Location and vendor filters
│   ├── Bill-status filter
│   ├── Bills table
│   └── Bill detail / approval / due-date actions
├── Store Dashboard
│   ├── Store selector
│   ├── Chart-type selector
│   └── Sales chart
├── Gift Card
│   ├── Phone/card lookup form
│   ├── Balance + customer details
│   └── Transactions table
└── Vendor Management
    ├── Vendor selector
    ├── Category filter
    ├── Vendor-sheet file selection/upload
    └── Vendor-item table/status
```

The current source of truth for page behavior is the legacy Oracle JET/Knockout app:

| UI area | Legacy view | Legacy view model | Key Java API areas |
| --- | --- | --- | --- |
| Shell, navigation, user/admin dialogs | `com.konark/src/main/resources/static/index.html` | `.../js/appController.js` | `/login`, `/user/details`, `/administration/*` |
| Order Placement | `.../js/views/orderplacement.html` | `.../js/viewModels/orderplacement.js` | `/stores`, `/vendors`, `/vendorItems/*`, `/inventory/*`, `/salesHistory`, `/productorder*` |
| Accounts Payable | `.../js/views/accountspayable.html` | `.../js/viewModels/accountspayable.js` | `/accountspayable/*` |
| Store Dashboard | `.../js/views/storedashboard.html` | `.../js/viewModels/storedashboard.js` | `/stores`, `/salesHistory/totalSales` |
| Gift Card | `.../js/views/giftcard.html` | `.../js/viewModels/giftcard.js` | `/giftCard/transactions` |
| Vendor Management | `.../js/views/vendormanagement.html` | `.../js/viewModels/vendormanagement.js` | `/vendors`, `/vendorItems/*` |

## Migration status

1. Shell, auth/session, navigation — React implementation started; admin management remains a legacy-only placeholder.
2. Order Placement — store/vendor catalog, category/department/search, inventory display/search, vendor reference, sales history, delayed draft save/restore, review, commit and PDF download are implemented against the existing Java endpoints.
3. Vendor Management — vendor list, item list, category filter and file upload are implemented.
4. Gift Card — lookup form, balance/details and transaction table are implemented.
5. Store Dashboard — store/chart controls and sales data visualization are implemented.
6. Accounts Payable — filters, table and bill-detail status actions are implemented; the live `/accountspayable/vendors` endpoint returned HTTP 500 during inspection, so this needs backend verification before release.
7. “Product Management” — legacy test-account tab exists in the DOM but has no configured Oracle JET route. React shows an unmigrated placeholder until its intended page/API is identified.

The React app uses native HTML controls and the current API contract. It has not been deployed. Before production cutover, test the full order draft/submit flow in a non-production environment, verify AP with the backend owner, add end-to-end coverage, and compare every page against `PRODUCTION-DOM-REFERENCE.md`. Avoid loading Oracle JET in the React app.
