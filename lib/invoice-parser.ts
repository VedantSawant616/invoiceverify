import { InvoiceData, InvoiceLineItem } from '@/types/invoice';

/**
 * Improved NLP-based invoice data parser
 * Extracts structured invoice data from raw OCR text using:
 *   - Column-position-aware line item extraction
 *   - Multi-line description merging
 *   - Flexible number parsing (currency, commas, parenthesised negatives)
 *   - Weighted header detection
 *   - Robust metadata / address filtering
 */

// ─── Utility helpers ───────────────────────────────────────────

/** Parse a number from a potentially messy OCR string */
function parseNumber(raw: string): number {
    if (!raw) return 0;
    // Handle parenthesised negatives: (1,200.00) → -1200
    const isNeg = /^\(.*\)$/.test(raw.trim());
    const cleaned = raw.replace(/[$€£₹,\s()]/g, '').trim();
    const num = parseFloat(cleaned);
    if (isNaN(num)) return 0;
    return isNeg ? -num : num;
}

/** Normalise date strings into YYYY-MM-DD */
function parseDate(raw: string): string {
    const trimmed = raw.trim();

    const iso = trimmed.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (iso) return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;

    const dmy = trimmed.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);
    if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;

    const mdy = trimmed.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
    if (mdy) {
        const year = mdy[3].length === 2 ? '20' + mdy[3] : mdy[3];
        return `${year}-${mdy[1].padStart(2, '0')}-${mdy[2].padStart(2, '0')}`;
    }

    const monthNames: Record<string, string> = {
        january: '01', february: '02', march: '03', april: '04',
        may: '05', june: '06', july: '07', august: '08',
        september: '09', october: '10', november: '11', december: '12',
        jan: '01', feb: '02', mar: '03', apr: '04',
        jun: '06', jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
    };

    // "March 15, 2024" or "Mar 15 2024"
    const namedMonth = trimmed.match(/([A-Za-z]+)\s+(\d{1,2}),?\s*(\d{4})/);
    if (namedMonth) {
        const m = monthNames[namedMonth[1].toLowerCase()];
        if (m) return `${namedMonth[3]}-${m}-${namedMonth[2].padStart(2, '0')}`;
    }

    // "15 March 2024"
    const dayMonth = trimmed.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
    if (dayMonth) {
        const m = monthNames[dayMonth[2].toLowerCase()];
        if (m) return `${dayMonth[3]}-${m}-${dayMonth[1].padStart(2, '0')}`;
    }

    return trimmed;
}

// ─── Classification helpers ────────────────────────────────────

function isAddressLine(line: string): boolean {
    const lower = line.toLowerCase();
    if (/\b(street|st\.|road|rd\.|lane|ln\.|avenue|ave\.|blvd|drive|dr\.|park|plaza|suite|ste\.|floor|building|tower)/i.test(lower)) return true;
    if (/\b(town|city|nagar|colony|district|state|province|country)\b/i.test(lower)) return true;
    if (/,\s*[A-Z]{2}\s+\d{5}/i.test(line)) return true;   // "City, CA 90210"
    if (/\b\d{5,6}\s*$/.test(line.trim())) return true;      // ends with zip/pin
    if (/\b(pin|zip)\s*[:\-]?\s*\d+/i.test(lower)) return true;
    return false;
}

function isMetadataLine(line: string): boolean {
    const lower = line.toLowerCase().trim();
    if (lower.length < 2) return true;

    const patterns = [
        /^(tax\s*invoice|proforma|invoice\s*no|invoice\s*#|invoice\s*number|invoice\s*date|inv\s*no)/i,
        /^(date\s*[:\-]|from\s*[:\-]|bill\s*to|bill\s*from|sold\s*to|ship\s*to|to\s*[:\-]|buyer|seller|consignee)/i,
        /^(phone|tel|fax|mobile|email|website|www|http|gstin|gst\s*no|gst\s*#|pan\s*no|pan\s*#|cin|tin|vat)/i,
        /^(authorized|signature|for\s+|terms|note|remark|thank|page\s*\d|e\s*&\s*o\.?e)/i,
        /^(subtotal|sub\s*total|tax\s*[@(]|total|grand\s*total|balance|net\s|amount\s*due|paid|discount|round|cgst|sgst|igst|cess|vat|service\s*tax)/i,
        /^(payment\s*(method|mode|terms|due)|bank\s*(name|account|details)|ifsc|swift|upi|cheque)/i,
        /^(place\s*of\s*(supply|delivery)|state\s*(code|name))/i,
        /^(hsn|sac)\s*(code)?/i,
    ];
    if (patterns.some(p => p.test(lower))) return true;
    if (isAddressLine(line)) return true;
    if (/^[+]?[\d\s\-()]{7,}$/.test(lower.trim())) return true;  // phone number
    if (/^[\w.]+@[\w.]+\.\w+$/.test(lower.trim())) return true;   // email
    if (/^GSTIN/i.test(lower)) return true;

    return false;
}

/** Weighted header detection — returns a score */
function headerScore(line: string): number {
    const lower = line.toLowerCase();
    const keywords: [string, number][] = [
        ['description', 3], ['item', 2], ['product', 2], ['particular', 2], ['goods', 1], ['service', 1],
        ['qty', 3], ['quantity', 3], ['units', 1],
        ['rate', 2], ['price', 2], ['unit price', 3], ['unit cost', 2],
        ['amount', 2], ['total', 2],
        ['s.no', 1], ['s no', 1], ['sr', 1], ['sl', 1], ['#', 1],
        ['hsn', 1], ['sac', 1], ['uom', 1],
    ];
    let score = 0;
    for (const [kw, weight] of keywords) {
        if (lower.includes(kw)) score += weight;
    }
    return score;
}

function isStopRow(line: string): boolean {
    return /^\s*(subtotal|sub\s*total|tax\s*[@(]|total|grand\s*total|net\s*total|amount\s*due|balance\s*due|discount|round\s*off|cgst|sgst|igst|vat|service\s*tax|thank|note|terms|authorized|signature|for\s+[A-Z])/i.test(line);
}

// ─── Extraction functions ──────────────────────────────────────

function extractInvoiceNumber(text: string): string {
    const patterns = [
        /(?:invoice\s*(?:#|no\.?|number)\s*[:\-]?\s*)([A-Za-z0-9\-\/]+)/i,
        /(?:inv\s*(?:#|no\.?)\s*[:\-]?\s*)([A-Za-z0-9\-\/]+)/i,
        /(?:bill\s*(?:#|no\.?|number)\s*[:\-]?\s*)([A-Za-z0-9\-\/]+)/i,
        /(?:receipt\s*(?:#|no\.?|number)\s*[:\-]?\s*)([A-Za-z0-9\-\/]+)/i,
    ];
    for (const p of patterns) {
        const m = text.match(p);
        if (m) return m[1].trim();
    }
    const fallback = text.match(/\b(INV[\-\/]?\d{3,}[\-\/]?\d*)\b/i);
    if (fallback) return fallback[1];
    return 'UNKNOWN';
}

function extractDate(text: string): string {
    const patterns = [
        /(?:invoice\s*date\s*[:\-]?\s*)([^\n]{6,20})/i,
        /(?:date\s*[:\-]\s*)([^\n]{6,20})/i,
        /(?:dated?\s*[:\-]?\s*)([^\n]{6,20})/i,
    ];
    for (const p of patterns) {
        const m = text.match(p);
        if (m) {
            const parsed = parseDate(m[1]);
            if (parsed !== m[1].trim()) return parsed;
        }
    }
    const datePatterns = [
        /(\d{4}-\d{1,2}-\d{1,2})/,
        /(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/,
        /([A-Za-z]+\s+\d{1,2},?\s*\d{4})/,
    ];
    for (const p of datePatterns) {
        const m = text.match(p);
        if (m) return parseDate(m[1]);
    }
    return new Date().toISOString().split('T')[0];
}

function extractVendorName(text: string): string {
    const patterns = [
        /(?:from\s*[:\-]\s*)([^\n]+)/i,
        /(?:bill\s*from\s*[:\-]?\s*)([^\n]+)/i,
        /(?:vendor\s*[:\-]?\s*)([^\n]+)/i,
        /(?:supplier\s*[:\-]?\s*)([^\n]+)/i,
        /(?:seller\s*[:\-]?\s*)([^\n]+)/i,
        /(?:company\s*[:\-]?\s*)([^\n]+)/i,
    ];
    for (const p of patterns) {
        const m = text.match(p);
        if (m && m[1].trim().length > 1 && m[1].trim().length < 100) {
            return m[1].trim();
        }
    }
    // Fallback: first non-metadata, non-address, non-numeric line
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 2 && l.length < 80);
    for (const line of lines) {
        if (/^(tax|invoice|date|bill|total|qty|item|desc|amount|#|s\.?no|phone|email|gst|receipt)/i.test(line)) continue;
        if (/^\d+[\/\-\.]\d+/.test(line)) continue;
        if (isAddressLine(line)) continue;
        if (/^[\d\s\-+()]+$/.test(line)) continue;
        return line;
    }
    return 'Unknown Vendor';
}

// ─── Line item extraction (heavily improved) ───────────────────

/** All number-like tokens in a string with their character positions */
interface NumberToken { value: number; start: number; end: number; raw: string }

function findNumberTokens(line: string): NumberToken[] {
    const regex = /[$€£₹]?\s*[\d,]+\.?\d*/g;
    const tokens: NumberToken[] = [];
    let m: RegExpExecArray | null;
    while ((m = regex.exec(line)) !== null) {
        const raw = m[0];
        const value = parseNumber(raw);
        if (value > 0 || /\d/.test(raw)) {
            tokens.push({ value, start: m.index, end: m.index + raw.length, raw });
        }
    }
    return tokens;
}

/**
 * Try to detect column boundaries from a header row.
 * Returns approximate character positions for [description, qty, unitPrice, total].
 */
interface ColumnPositions { descStart: number; descEnd: number; numCols: { label: string; pos: number }[] }

function detectColumns(headerLine: string): ColumnPositions | null {
    const lower = headerLine.toLowerCase();

    // Find positions of known header keywords
    const descKeywords = ['description', 'item', 'product', 'particular', 'goods', 'service'];
    const qtyKeywords = ['qty', 'quantity', 'units'];
    const priceKeywords = ['rate', 'price', 'unit price', 'unit cost', 'mrp'];
    const totalKeywords = ['amount', 'total', 'value'];

    function findFirst(keywords: string[]): number {
        for (const kw of keywords) {
            const idx = lower.indexOf(kw);
            if (idx !== -1) return idx;
        }
        return -1;
    }

    const descPos = findFirst(descKeywords);
    const qtyPos = findFirst(qtyKeywords);
    const pricePos = findFirst(priceKeywords);
    const totalPos = findFirst(totalKeywords);

    if (descPos === -1) return null;

    const numCols: { label: string; pos: number }[] = [];
    if (qtyPos !== -1) numCols.push({ label: 'qty', pos: qtyPos });
    if (pricePos !== -1) numCols.push({ label: 'price', pos: pricePos });
    if (totalPos !== -1) numCols.push({ label: 'total', pos: totalPos });

    // Sort numeric columns by position
    numCols.sort((a, b) => a.pos - b.pos);

    const descEnd = numCols.length > 0 ? numCols[0].pos : headerLine.length;

    return { descStart: descPos, descEnd, numCols };
}

/**
 * Extract description and numbers from a data line using column positions.
 * Falls back to trailing-number heuristic if columns aren't available.
 */
function extractLineData(
    line: string,
    columns: ColumnPositions | null
): { desc: string; numbers: number[] } | null {
    const numberTokens = findNumberTokens(line);
    if (numberTokens.length < 1) return null;

    if (columns && columns.numCols.length >= 2) {
        // ── Column-position-aware extraction ──
        // Description = text before the first numeric column area
        const beforeNumbers = Math.min(...numberTokens.map(t => t.start));
        let desc = line.substring(0, beforeNumbers).trim();

        // Strip leading serial number
        desc = desc.replace(/^\d+[\.\)\s]+/, '').trim();
        if (desc.length < 2) return null;

        // Assign numbers to columns by proximity
        const numbers = numberTokens.map(t => t.value);
        return { desc, numbers };
    }

    // ── Fallback: trailing-number heuristic ──
    const tokens = line.trim().split(/\s{2,}|\t+/);  // Split on 2+ spaces or tabs (tabular data)
    if (tokens.length < 2) {
        // Try single-space split
        return splitTrailingNumbers(line);
    }

    // Find where numbers start from the right
    const nums: number[] = [];
    let textEndIdx = tokens.length;
    for (let i = tokens.length - 1; i >= 0; i--) {
        const val = parseNumber(tokens[i]);
        if (val > 0 && /\d/.test(tokens[i])) {
            nums.unshift(val);
            textEndIdx = i;
        } else {
            break;
        }
    }

    if (nums.length < 1 || textEndIdx < 1) return splitTrailingNumbers(line);

    let desc = tokens.slice(0, textEndIdx).join(' ').trim();
    desc = desc.replace(/^\d+[\.\)\s]+/, '').trim();
    if (desc.length < 2) return null;

    return { desc, numbers: nums };
}

/** Original trailing-number split as final fallback */
function splitTrailingNumbers(line: string): { desc: string; numbers: number[] } | null {
    const tokens = line.trim().split(/\s+/);
    const numbers: number[] = [];
    let lastTextIdx = tokens.length - 1;

    for (let i = tokens.length - 1; i >= 0; i--) {
        const cleaned = tokens[i].replace(/[$€£₹,]/g, '');
        if (/^\d+\.?\d*$/.test(cleaned) && parseFloat(cleaned) >= 0) {
            numbers.unshift(parseFloat(cleaned));
            lastTextIdx = i - 1;
        } else {
            break;
        }
    }

    if (numbers.length < 1 || lastTextIdx < 0) return null;

    let text = tokens.slice(0, lastTextIdx + 1).join(' ').trim();
    text = text.replace(/^\d+[\.\)\s]+/, '').trim();
    if (text.length < 2) return null;

    return { desc: text, numbers };
}

function extractLineItems(text: string): InvoiceLineItem[] {
    const items: InvoiceLineItem[] = [];
    const lines = text.split('\n').map(l => l.trimEnd()).filter(l => l.trim().length > 0);

    console.log('── All lines for parsing ──');
    lines.forEach((l, i) => console.log(`  [${i}] "${l}"`));

    // ── Find table header ──
    let startIdx = 0;
    let bestHeaderScore = 0;
    let columns: ColumnPositions | null = null;

    for (let i = 0; i < Math.min(lines.length, 30); i++) {
        const score = headerScore(lines[i]);
        if (score > bestHeaderScore) {
            bestHeaderScore = score;
            startIdx = i + 1;
            columns = detectColumns(lines[i]);
            console.log(`  → Header candidate at line ${i} (score ${score}): "${lines[i]}"`);
        }
    }

    if (bestHeaderScore < 3) {
        // No clear header found — try from the beginning, skip metadata
        startIdx = 0;
        console.log('  → No clear header found, scanning from start');
    }

    // ── Process each line after the header ──
    for (let i = startIdx; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        // Stop at totals / footer
        if (isStopRow(trimmed)) {
            console.log(`  → Stopping at line ${i}: "${trimmed}"`);
            break;
        }

        // Skip metadata
        if (isMetadataLine(trimmed)) continue;

        // Skip lines that are just dashes or equals
        if (/^[\-=_.*]+$/.test(trimmed)) continue;

        // Try to extract data
        const parsed = extractLineData(line, columns);
        if (!parsed) {
            // Multi-line description: append to previous item if this line is pure text
            if (items.length > 0 && trimmed.length > 2 && !/\d/.test(trimmed) && !isMetadataLine(trimmed)) {
                items[items.length - 1].description += ' ' + trimmed;
                console.log(`  ↳ Appended to previous: "${trimmed}"`);
            }
            continue;
        }

        let { desc, numbers } = parsed;

        // Skip if description looks like metadata
        if (isMetadataLine(desc)) continue;

        // Parse numbers based on count
        let quantity: number, unitPrice: number, total: number;

        if (numbers.length >= 3) {
            // Take the last 3: assume [qty, unitPrice, total]
            const n = numbers.slice(-3);
            quantity = n[0];
            unitPrice = n[1];
            total = n[2];
        } else if (numbers.length === 2) {
            // Could be [unitPrice, total] with qty=1, or [qty, total]
            const a = numbers[0], b = numbers[1];
            if (a <= 1000 && b > a && Number.isInteger(a) && a > 0) {
                // Likely qty, total
                quantity = a;
                unitPrice = b / a;
                total = b;
            } else {
                quantity = 1;
                unitPrice = a;
                total = b;
            }
        } else if (numbers.length === 1) {
            // Single number — treat as total with qty=1
            quantity = 1;
            unitPrice = numbers[0];
            total = numbers[0];
        } else {
            continue;
        }

        // ── Validate: qty × price ≈ total (generous tolerance) ──
        if (quantity > 0 && unitPrice > 0 && total > 0) {
            const expected = quantity * unitPrice;
            const ratio = total / expected;

            if (ratio >= 0.3 && ratio <= 3.5) {
                console.log(`  ✓ Item: "${desc}" qty=${quantity} price=${unitPrice} total=${total}`);
                items.push({ description: desc, quantity, unitPrice, total });
            } else if (numbers.length >= 3) {
                // Try alternate interpretation: [serialNo, qty, unitPrice, total]
                // or the numbers might just be in a different order
                const alt = numbers.slice(-2);
                const altQty = 1;
                const altPrice = alt[0];
                const altTotal = alt[1];
                const altRatio = altTotal / (altQty * altPrice);

                if (altRatio >= 0.3 && altRatio <= 3.5 && altTotal > 0) {
                    console.log(`  ✓ Item (alt): "${desc}" qty=${altQty} price=${altPrice} total=${altTotal}`);
                    items.push({ description: desc, quantity: altQty, unitPrice: altPrice, total: altTotal });
                } else {
                    console.log(`  ✗ Rejected (ratio ${ratio.toFixed(2)}): "${desc}" [${numbers.join(', ')}]`);
                }
            } else {
                console.log(`  ✗ Rejected (ratio ${ratio.toFixed(2)}): "${desc}" [${numbers.join(', ')}]`);
            }
        } else if (total > 0) {
            // Accept items where we at least have a total
            console.log(`  ✓ Item (total only): "${desc}" qty=${quantity} price=${unitPrice} total=${total}`);
            items.push({ description: desc, quantity: quantity || 1, unitPrice: unitPrice || total, total });
        }
    }

    // Auto-repair: fill missing totals
    for (const item of items) {
        if (item.total === 0 && item.quantity > 0 && item.unitPrice > 0) {
            item.total = item.quantity * item.unitPrice;
        }
    }

    return items;
}

function extractTotalAmount(text: string, lineItems: InvoiceLineItem[]): number {
    const patterns = [
        /(?:grand\s*total\s*[:\-]?\s*)[₹$€£]?\s*([\d,]+\.?\d*)/i,
        /(?:total\s*(?:amount)?\s*(?:due)?\s*[:\-]?\s*)[₹$€£]?\s*([\d,]+\.?\d*)/i,
        /(?:amount\s*due\s*[:\-]?\s*)[₹$€£]?\s*([\d,]+\.?\d*)/i,
        /(?:net\s*(?:amount|total|payable)\s*[:\-]?\s*)[₹$€£]?\s*([\d,]+\.?\d*)/i,
        /(?:balance\s*due\s*[:\-]?\s*)[₹$€£]?\s*([\d,]+\.?\d*)/i,
    ];

    const reversedLines = text.split('\n').reverse();
    for (const line of reversedLines) {
        for (const p of patterns) {
            const m = line.match(p);
            if (m) {
                const amount = parseNumber(m[1]);
                if (amount > 0) return amount;
            }
        }
    }

    // Look for standalone "Total  902.7" pattern
    for (const line of reversedLines) {
        const m = line.match(/^\s*total\s+[₹$€£]?\s*([\d,]+\.?\d*)\s*$/i);
        if (m) {
            const amount = parseNumber(m[1]);
            if (amount > 0) return amount;
        }
    }

    // Fallback: sum of line items
    if (lineItems.length > 0) {
        return lineItems.reduce((sum, item) => sum + item.total, 0);
    }
    return 0;
}

// ─── Main parser ───────────────────────────────────────────────

export function parseInvoiceText(rawText: string): InvoiceData {
    const invoiceNumber = extractInvoiceNumber(rawText);
    const date = extractDate(rawText);
    const vendorName = extractVendorName(rawText);
    const lineItems = extractLineItems(rawText);
    const totalAmount = extractTotalAmount(rawText, lineItems);

    return { invoiceNumber, date, vendorName, lineItems, totalAmount };
}
