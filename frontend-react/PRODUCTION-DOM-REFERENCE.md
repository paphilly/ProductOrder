# Production UI DOM reference

Captured from the production app while signed in with the test account. Inspection was read-only: no gift-card lookup, bill approval, upload, order draft, or order submission was performed. Dynamic API data was not treated as a UI requirement because some production calls failed during capture.

## Shared shell

```text
body
└── #globalBody
    └── #pageContent
        ├── header.fixed-header
        │   ├── .logo (Konark logo; home action)
        │   ├── nav / page tabs (permission-controlled)
        │   │   ├── Order Placement
        │   │   ├── Gift Card
        │   │   ├── Accounts Payable
        │   │   ├── Store Dashboard
        │   │   ├── Product Management (see route defect below)
        │   │   └── Vendor Management
        │   └── user menu (initials/avatar, admin/help/sign-out options)
        ├── page module
        ├── footer
        ├── Help dialog
        └── User administration dialog (admin-only)
```

## Page module trees

```text
Login
└── centered branded card
    ├── username input
    ├── password input
    └── Login action / validation messages

Order Placement
└── bordered order workspace
    ├── Store selector ── All Products toggle ── Store Inventory toggle ── Order Total/status
    ├── Vendor selector ── Saved Draft selector
    ├── Department multi-select
    ├── Category selector ── Product search
    ├── Product table
    │   ├── product / vendor part / item / category / case units / product price
    │   ├── order quantity controls
    │   ├── recently ordered quantity
    │   └── current inventory
    ├── Review order / Place Order actions
    └── Right-side reference panel
        ├── Vendor Reference table
        ├── Sales History table
        └── Store Inventory search + table

Gift Card
└── bordered form
    ├── phone number input
    ├── gift card number input
    ├── Submit action
    └── result area (customer name, balance, transaction table)

Accounts Payable
└── bordered workspace
    ├── location multi-select ── vendor selector
    ├── bill-status multi-select
    ├── bills table (vendor, bill #, bill date, balance, status)
    └── selected bill detail / due-date / approval controls

Store Dashboard
└── bordered workspace
    ├── store selector
    ├── chart-type selector
    └── sales chart

Vendor Management
└── bordered workspace
    ├── vendor selector
    ├── category filter
    ├── file picker (.xls, .xlsx, .csv) + upload action + upload status/messages
    └── vendor item table (part, item, category, costs, case size, status)
```

## Runtime observations / limitations

- The test account exposed all six labels above. “Product Management” is not configured in the legacy router (`appController.js`); selecting it produced `Invalid path "/Product Management"` and left the previously displayed module in place. The React migration should not reproduce this broken behavior; treat that tab as a separate/unimplemented page until its intended functionality is confirmed.
- During capture, `/accountspayable/vendors` returned HTTP 500 and the legacy view model threw while reading `Vendors`. Thus the Accounts Payable DOM shape is captured from the page template, but data-loaded production state could not be verified.
- The user-facing production app is Oracle JET custom elements plus Knockout bindings. A generic DOM-to-JSX conversion would copy upgraded widget markup but not port JET events, data providers, validation, or view-model behavior. The existing view templates and view models are the migration source; React components should reproduce their visible contract and call the same Java API.

## Source templates used to cross-check the live DOM

- `com.konark/src/main/resources/static/index.html`
- `com.konark/src/main/resources/static/js/views/login.html`
- `com.konark/src/main/resources/static/js/views/orderplacement.html`
- `com.konark/src/main/resources/static/js/views/giftcard.html`
- `com.konark/src/main/resources/static/js/views/accountspayable.html`
- `com.konark/src/main/resources/static/js/views/storedashboard.html`
- `com.konark/src/main/resources/static/js/views/vendormanagement.html`
