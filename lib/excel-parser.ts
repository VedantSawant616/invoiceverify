import * as XLSX from 'xlsx';
import { ExcelRow } from '@/types/invoice';

/**
 * Find the best matching column index using priority-ordered matchers.
 * First matcher that finds a result wins.
 */
function findBestColumnIndex(headers: string[], matchers: Array<(h: string) => boolean>): number {
    for (const matcher of matchers) {
        const idx = headers.findIndex(matcher);
        if (idx !== -1) return idx;
    }
    return -1;
}

/**
 * Parse Excel file and extract invoice data
 * @param file - The Excel file (.xlsx, .xls)
 * @returns Array of parsed Excel rows
 */
export async function parseExcelFile(file: File): Promise<ExcelRow[]> {
    try {
        // Read the file as array buffer
        const arrayBuffer = await file.arrayBuffer();

        // Parse the Excel file
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });

        // Get the first worksheet
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];

        // Convert to JSON
        const rawData: any[] = XLSX.utils.sheet_to_json(worksheet, {
            header: 1, // Use array of arrays format
            defval: '', // Default value for empty cells
        });

        // Find the header row (usually first row with data)
        let headerRowIndex = -1;
        let headers: string[] = [];

        for (let i = 0; i < Math.min(5, rawData.length); i++) {
            const row = rawData[i];
            if (Array.isArray(row) && row.length > 0) {
                // Convert to lowercase for easier matching
                const potentialHeaders = row.map((cell: any) =>
                    String(cell).toLowerCase().trim()
                );

                // Check if this looks like a header row
                if (
                    potentialHeaders.some((h: string) =>
                        h.includes('description') || h.includes('item') || h.includes('product')
                    ) &&
                    potentialHeaders.some((h: string) =>
                        h.includes('quantity') || h.includes('qty')
                    )
                ) {
                    headerRowIndex = i;
                    headers = potentialHeaders;
                    break;
                }
            }
        }

        // If no header found, assume first row is header
        if (headerRowIndex === -1) {
            headerRowIndex = 0;
            headers = rawData[0]?.map((cell: any) =>
                String(cell).toLowerCase().trim()
            ) || [];
        }

        // Find column indices — use priority-based matching to avoid
        // picking 'Client Name' when an 'Item' column exists
        const descriptionCol = findBestColumnIndex(headers, [
            // High priority: exact item/description columns
            (h: string) => h === 'item' || h === 'description' || h === 'product' || h === 'service',
            // Medium: contains item/description/product
            (h: string) => (h.includes('item') || h.includes('description') || h.includes('product')) && !h.includes('client') && !h.includes('customer'),
            // Low: 'particulars', 'goods'
            (h: string) => h.includes('particular') || h.includes('goods'),
        ]);
        const quantityCol = headers.findIndex((h: string) =>
            h.includes('quantity') || h.includes('qty') || h.includes('units')
        );
        const unitPriceCol = headers.findIndex((h: string) =>
            h.includes('unit') || h.includes('price') || h.includes('rate')
        );
        const totalCol = headers.findIndex((h: string) =>
            h.includes('total') || h.includes('amount')
        );

        // Parse data rows
        const excelRows: ExcelRow[] = [];

        for (let i = headerRowIndex + 1; i < rawData.length; i++) {
            const row = rawData[i];
            if (!Array.isArray(row) || row.length === 0) continue;

            // Extract values
            const description = String(row[descriptionCol] || '').trim();
            const quantity = parseFloat(String(row[quantityCol] || '0'));
            const unitPrice = parseFloat(String(row[unitPriceCol] || '0'));
            const total = parseFloat(String(row[totalCol] || '0'));

            // Skip rows with no description or all zeros
            if (!description || (quantity === 0 && unitPrice === 0 && total === 0)) {
                continue;
            }

            excelRows.push({
                description,
                quantity,
                unitPrice,
                total,
            });
        }

        if (excelRows.length === 0) {
            throw new Error('No valid data rows found in Excel file');
        }

        return excelRows;
    } catch (error) {
        console.error('Excel parsing error:', error);
        throw new Error(`Failed to parse Excel file: ${(error as Error).message}`);
    }
}

/**
 * Validate Excel file before parsing
 * @param file - The file to validate
 * @returns true if valid, throws error otherwise
 */
export function validateExcelFile(file: File): boolean {
    const validExtensions = ['.xlsx', '.xls'];
    const fileName = file.name.toLowerCase();

    if (!validExtensions.some(ext => fileName.endsWith(ext))) {
        throw new Error('Invalid file type. Please upload an Excel file (.xlsx or .xls)');
    }

    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
        throw new Error('File size exceeds 5MB limit');
    }

    return true;
}
