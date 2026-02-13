# InvoiceVerify

AI-powered invoice reconciliation system that compares invoice photos against Excel data and highlights discrepancies.

## Features

- 📸 **AI OCR** - Automatic invoice data extraction using Gemini Vision
- 📊 **Excel Parsing** - Smart column detection and data extraction
- 🔍 **Smart Comparison** - Fuzzy matching with 1% tolerance for amounts
- 🎨 **Premium UI** - Dark mode with glassmorphism effects
- ✏️ **Inline Editing** - Fix errors directly in the app
- 💾 **Excel Export** - Download verified data

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure API Key
Create a `.env.local` file:
```
NEXT_PUBLIC_GEMINI_API_KEY=your_api_key_here
```

Get your API key from: https://makersuite.google.com/app/apikey

### 3. Run Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## How to Use

1. **Upload Invoice Photo** - Drop your invoice image (PNG, JPG, or PDF)
2. **Upload Excel File** - Upload your manually entered Excel sheet
3. **View Results** - See highlighted discrepancies
4. **Fix & Export** - Correct errors and download verified Excel

## Tech Stack

- **Framework:** Next.js 14 with TypeScript
- **AI:** Google Gemini Vision API
- **Excel:** SheetJS (xlsx)
- **Styling:** Tailwind CSS v4
- **UI:** Custom components with glassmorphism

## Project Structure

```
invoice/
├── app/                    # Next.js pages
│   ├── reconcile/         # Main workflow
│   └── page.tsx           # Landing page
├── components/            # React components
│   ├── ui/               # Base UI components
│   ├── upload/           # File uploaders
│   ├── results/          # Display components
│   └── editor/           # Excel editor
├── lib/                  # Core services
│   ├── gemini.ts        # AI OCR
│   ├── excel-parser.ts  # Excel parsing
│   ├── reconciliation.ts # Comparison logic
│   └── excel-exporter.ts # Export utility
└── types/               # TypeScript definitions
```

## Discrepancy Detection

The system detects 5 types of discrepancies:

- **Missing Items** - In invoice but not in Excel
- **Extra Items** - In Excel but not in invoice
- **Amount Mismatch** - Price/total differences (>1%)
- **Quantity Mismatch** - Quantity differences
- **Description Mismatch** - Similar but not exact matches

## Build

```bash
npm run build
```

## License

MIT
