import { InvoiceData } from '@/types/invoice';

export interface InvoiceExtractionResult {
    data: InvoiceData;
    rawOcrText: string;
    ocrConfidence: number;
}

/**
 * Extract invoice data from an image file using Gemini Vision API.
 * Sends the image to the server-side API route which calls Gemini.
 * 
 * @param imageFile - The invoice image file (PNG, JPG, PDF)
 * @param onProgress - Optional callback for progress (0-100)
 * @returns Extraction result with parsed data
 */
export async function extractInvoiceData(
    imageFile: File,
    onProgress?: (progress: number) => void
): Promise<InvoiceExtractionResult> {
    try {
        onProgress?.(10);

        // Send image to server-side API route
        const formData = new FormData();
        formData.append('image', imageFile);

        onProgress?.(20);

        const response = await fetch('/api/extract-invoice', {
            method: 'POST',
            body: formData,
        });

        onProgress?.(80);

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || `Server error: ${response.status}`);
        }

        const invoiceData: InvoiceData = await response.json();

        console.log('── Gemini Vision Result ──');
        console.log(JSON.stringify(invoiceData, null, 2));

        onProgress?.(100);

        return {
            data: invoiceData,
            rawOcrText: `Gemini Vision API — extracted ${invoiceData.lineItems.length} line item(s)`,
            ocrConfidence: invoiceData.lineItems.length > 0 ? 95 : 50,
        };
    } catch (error) {
        const message = (error as Error).message;
        throw new Error(`Invoice extraction failed: ${message}`);
    }
}
