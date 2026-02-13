import { InvoiceData, ExcelRow, ReconciliationResult, Discrepancy, DiscrepancyType } from '@/types/invoice';

/**
 * Calculate string similarity using Levenshtein distance
 * @param str1 - First string
 * @param str2 - Second string
 * @returns Similarity score (0-1, where 1 is identical)
 */
function stringSimilarity(str1: string, str2: string): number {
    const s1 = str1.toLowerCase().trim();
    const s2 = str2.toLowerCase().trim();

    if (s1 === s2) return 1;
    if (s1.length === 0 || s2.length === 0) return 0;

    // Levenshtein distance algorithm
    const matrix: number[][] = [];

    for (let i = 0; i <= s2.length; i++) {
        matrix[i] = [i];
    }

    for (let j = 0; j <= s1.length; j++) {
        matrix[0][j] = j;
    }

    for (let i = 1; i <= s2.length; i++) {
        for (let j = 1; j <= s1.length; j++) {
            if (s2.charAt(i - 1) === s1.charAt(j - 1)) {
                matrix[i][j] = matrix[i - 1][j - 1];
            } else {
                matrix[i][j] = Math.min(
                    matrix[i - 1][j - 1] + 1, // substitution
                    matrix[i][j - 1] + 1,     // insertion
                    matrix[i - 1][j] + 1      // deletion
                );
            }
        }
    }

    const maxLength = Math.max(s1.length, s2.length);
    const distance = matrix[s2.length][s1.length];

    return 1 - (distance / maxLength);
}

/**
 * Compare two numbers with tolerance
 * @param value1 - First number
 * @param value2 - Second number
 * @param tolerancePercent - Allowed percentage difference (default 1%)
 * @returns true if values match within tolerance
 */
function numbersMatch(value1: number, value2: number, tolerancePercent: number = 1): boolean {
    if (value1 === value2) return true;

    const tolerance = Math.abs(value1) * (tolerancePercent / 100);
    const difference = Math.abs(value1 - value2);

    return difference <= tolerance;
}

/**
 * Reconcile invoice data with Excel data
 * Performs line-by-line comparison and identifies discrepancies
 * @param invoiceData - Data extracted from invoice image
 * @param excelData - Data parsed from Excel file
 * @returns Reconciliation result with discrepancies
 */
export function reconcileData(
    invoiceData: InvoiceData,
    excelData: ExcelRow[]
): ReconciliationResult {
    const discrepancies: Discrepancy[] = [];
    const invoiceItems = invoiceData.lineItems;
    const excelItems = excelData;

    // Track which Excel rows have been matched
    const matchedExcelIndices = new Set<number>();

    // Compare each invoice item with Excel items
    for (let i = 0; i < invoiceItems.length; i++) {
        const invoiceItem = invoiceItems[i];
        let bestMatchIndex = -1;
        let bestMatchScore = 0;

        // Find best matching Excel row based on description
        for (let j = 0; j < excelItems.length; j++) {
            if (matchedExcelIndices.has(j)) continue;

            const excelItem = excelItems[j];
            const similarity = stringSimilarity(invoiceItem.description, excelItem.description);

            if (similarity > bestMatchScore) {
                bestMatchScore = similarity;
                bestMatchIndex = j;
            }
        }

        // If we found a match (similarity > 80%)
        if (bestMatchIndex !== -1 && bestMatchScore >= 0.8) {
            matchedExcelIndices.add(bestMatchIndex);
            const excelItem = excelItems[bestMatchIndex];

            // Compare quantity
            if (invoiceItem.quantity !== excelItem.quantity) {
                discrepancies.push({
                    rowIndex: i,
                    type: 'quantity_mismatch',
                    field: 'quantity',
                    invoiceValue: invoiceItem.quantity,
                    excelValue: excelItem.quantity,
                    message: `Quantity mismatch for "${invoiceItem.description}": Invoice shows ${invoiceItem.quantity}, Excel shows ${excelItem.quantity}`,
                });
            }

            // Compare unit price (with 1% tolerance)
            if (!numbersMatch(invoiceItem.unitPrice, excelItem.unitPrice, 1)) {
                discrepancies.push({
                    rowIndex: i,
                    type: 'amount_mismatch',
                    field: 'unitPrice',
                    invoiceValue: invoiceItem.unitPrice,
                    excelValue: excelItem.unitPrice,
                    message: `Unit price mismatch for "${invoiceItem.description}": Invoice shows $${invoiceItem.unitPrice.toFixed(2)}, Excel shows $${excelItem.unitPrice.toFixed(2)}`,
                });
            }

            // Compare total (with 1% tolerance)
            if (!numbersMatch(invoiceItem.total, excelItem.total, 1)) {
                discrepancies.push({
                    rowIndex: i,
                    type: 'amount_mismatch',
                    field: 'total',
                    invoiceValue: invoiceItem.total,
                    excelValue: excelItem.total,
                    message: `Total mismatch for "${invoiceItem.description}": Invoice shows $${invoiceItem.total.toFixed(2)}, Excel shows $${excelItem.total.toFixed(2)}`,
                });
            }

            // Check if description is similar but not exact
            if (bestMatchScore < 1 && bestMatchScore >= 0.8) {
                discrepancies.push({
                    rowIndex: i,
                    type: 'description_mismatch',
                    field: 'description',
                    invoiceValue: invoiceItem.description,
                    excelValue: excelItem.description,
                    message: `Description differs slightly: Invoice says "${invoiceItem.description}", Excel says "${excelItem.description}"`,
                });
            }
        } else {
            // No match found - item is in invoice but not in Excel
            discrepancies.push({
                rowIndex: i,
                type: 'missing',
                field: 'item',
                invoiceValue: invoiceItem.description,
                excelValue: null,
                message: `Item "${invoiceItem.description}" found in invoice but not in Excel`,
            });
        }
    }

    // Check for items in Excel but not in invoice
    for (let j = 0; j < excelItems.length; j++) {
        if (!matchedExcelIndices.has(j)) {
            const excelItem = excelItems[j];
            discrepancies.push({
                rowIndex: -1,
                type: 'extra',
                field: 'item',
                invoiceValue: null,
                excelValue: excelItem.description,
                message: `Item "${excelItem.description}" found in Excel but not in invoice`,
            });
        }
    }

    return {
        matched: discrepancies.length === 0,
        discrepancies,
        summary: {
            totalInvoiceItems: invoiceItems.length,
            totalExcelItems: excelItems.length,
            totalDiscrepancies: discrepancies.length,
        },
    };
}
