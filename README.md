# BillingApp - GST Compliant Billing & Inventory Management

A desktop application similar to Vyapar/Busy for GST-compliant invoicing, inventory management, and accounting. Built with Electron, React, TypeScript, and SQLite.

## Features

### Core Modules
- **Company Setup** - Multi-company support with GST configuration
- **Party Management** - Customers & suppliers with GSTIN, credit limits, opening balances
- **Item Management** - Products & services with HSN/SAC codes, units, tax groups, stock tracking
- **Units of Measurement** - Custom units with decimal precision
- **Tax Groups** - GST rate configurations (CGST, SGST, IGST, CESS) with presets
- **Sales Invoicing** - GST-compliant invoices (B2B, B2C, Export)
- **Purchase Management** - Purchase invoices & orders
- **Stock Management** - Real-time stock levels, low stock alerts, stock movements
- **Reports** - Sales, Purchase, Stock, Accounting, GST reports (GSTR-1, GSTR-3B)
- **Settings** - Company, preferences, backup/restore, security

### Technical Features
- **Offline-First** - Works without internet, local SQLite database
- **Cross-Platform** - Windows, macOS, Linux support
- **GST Compliant** - Indian GST ready with HSN/SAC, e-invoice ready structure
- **Modern UI** - Clean, responsive interface with dark mode
- **TypeScript** - Full type safety
- **Database Migrations** - Versioned schema with automatic migrations

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Desktop**: Electron 28+
- **Database**: SQLite (better-sqlite3) with WAL mode
- **State Management**: Zustand + TanStack Query
- **Styling**: Tailwind CSS + Radix UI primitives
- **Routing**: React Router v6
- **Build**: electron-builder

## Prerequisites

- Node.js 18+ 
- npm or yarn
- Git

## Installation

```bash
# Clone the repository
git clone <repository-url>
cd billing-app

# Install dependencies
npm install

# Start development server
npm run dev
```

## Development

```bash
# Start both Vite dev server and Electron
npm run dev

# Start only Vite (for browser testing)
npm run dev:vite

# Run linting
npm run lint

# Build for production
npm run build
```

## Project Structure

```
billing-app/
├── src/
│   ├── electron/           # Electron main process
│   │   ├── main.ts         # Main entry point
│   │   └── preload.ts      # Preload script (IPC bridge)
│   ├── main/               # Main process modules
│   │   └── database/       # Database manager
│   ├── renderer/           # React frontend
│   │   ├── components/     # Reusable components
│   │   ├── pages/          # Page components
│   │   ├── stores/         # Zustand stores
│   │   ├── utils/          # Utilities
│   │   ├── App.tsx         # App root with routing
│   │   ├── main.tsx        # Entry point
│   │   └── index.css       # Global styles
│   └── shared/             # Shared types/constants
│       └── constants/
│           └── ipc.ts      # IPC channel definitions
├── public/                 # Static assets
├── index.html              # HTML template
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
└── postcss.config.js
```

## Database Schema

### Core Tables
- **companies** - Company/master data
- **parties** - Customers & suppliers
- **units** - Units of measurement
- **tax_groups** - GST tax group definitions
- **tax_group_rates** - Individual tax rates (CGST, SGST, IGST, CESS)
- **items** - Products & services
- **vouchers** - All transactions (sales, purchase, receipt, payment, journal, etc.)
- **voucher_items** - Line items for vouchers
- **ledger_entries** - Accounting ledger entries
- **stock_movements** - Stock in/out/adjustment tracking
- **app_settings** - Application settings

## GST Compliance

The application supports:
- **Invoice Types**: B2B, B2C, Export, SEZ
- **GST Rates**: 0%, 3%, 5%, 12%, 18%, 28% with CESS
- **HSN/SAC Codes**: For goods and services
- **GSTR-1**: Outward supplies report (B2B, B2C, Export, Credit/Debit notes)
- **GSTR-3B**: Monthly summary return
- **E-Invoice Ready**: IRN generation structure
- **E-Way Bill Ready**: Structure for e-way bill generation

## Building for Production

```bash
# Build for current platform
npm run build

# Build for specific platforms
npm run build -- --win
npm run build -- --mac
npm run build -- --linux
```

Output will be in the `dist/` folder.

## License

MIT License - see LICENSE file for details.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## Roadmap

- [ ] Complete Sales Invoice creation with PDF generation
- [ ] Purchase Invoice creation
- [ ] Payment/Receipt vouchers
- [ ] Journal entries
- [ ] GSTR-1 JSON export
- [ ] GSTR-3B calculation
- [ ] E-Invoice IRN integration
- [ ] E-Way Bill integration
- [ ] Barcode scanning
- [ ] Multi-user support with roles
- [ ] Cloud sync (optional)
- [ ] Mobile companion app