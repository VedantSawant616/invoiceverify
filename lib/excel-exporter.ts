import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { ExcelRow } from '@/types/invoice';

/**
 * Export data to Excel file and trigger download
 * @param data - Array of Excel rows to export
 * @param filename - Name of the file (without extension)
 */
export function exportToExcel(data: ExcelRow[], filename: string = 'verified_invoice'): void {
    try {
        // Create worksheet from data
        const worksheet = XLSX.utils.json_to_sheet(data, {
            header: ['description', 'quantity', 'unitPrice', 'total'],
        });

        // Set column widths
        worksheet['!cols'] = [
            { wch: 40 }, // description
            { wch: 10 }, // quantity
            { wch: 12 }, // unitPrice
            { wch: 12 }, // total
        ];

        // Format headers
        const headers = ['Description', 'Quantity', 'Unit Price', 'Total'];
        XLSX.utils.sheet_add_aoa(worksheet, [headers], { origin: 'A1' });

        // Create workbook
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Invoice Data');

        // Generate Excel file
        const excelBuffer = XLSX.write(workbook, {
            bookType: 'xlsx',
            type: 'array'
        });

        // Create blob and trigger download
        const blob = new Blob([excelBuffer], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        });

        saveAs(blob, `${filename}.xlsx`);
    } catch (error) {
        console.error('Excel export error:', error);
        throw new Error(`Failed to export Excel file: ${(error as Error).message}`);
    }
}
