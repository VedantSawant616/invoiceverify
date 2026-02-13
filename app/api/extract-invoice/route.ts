import { NextRequest, NextResponse } from 'next/server';

// Force rebuild timestamp: 2026-02-13

/**
 * Server-side API route that calls Gemini Vision to extract
 * structured invoice data from an image.
 *
 * POST /api/extract-invoice
 * Body: FormData with an 'image' file
 * Returns: JSON with invoice data
 */

// Models to try in order of preference (based on available models for this key)
const MODELS = [
    'gemini-2.0-flash',        // Available and fast
    'gemini-2.0-flash-001',    // Specific version
    'gemini-flash-latest',     // Generic latest alias
    'gemini-2.5-flash',        // Newer experimental?
    'gemini-1.5-flash',        // Fallback just in case list was partial
];

const EXTRACTION_PROMPT = `You are an expert invoice data extractor. Analyze this invoice image and extract ALL data into the following JSON structure. Be extremely precise with numbers and descriptions.

Return ONLY valid JSON (no markdown, no code fences, no explanation):

{
  "invoiceNumber": "string",
  "date": "YYYY-MM-DD",
  "vendorName": "string",
  "lineItems": [
    {
      "description": "item name/description",
      "quantity": number,
      "unitPrice": number,
      "total": number
    }
  ],
  "totalAmount": number
}

Rules:
- Extract EVERY line item from the invoice table
- Use the exact item descriptions as written
- Numbers should be plain numbers without currency symbols
- If quantity × unitPrice doesn't equal total, use the values as printed
- Date must be in YYYY-MM-DD format
- If a field is not found, use "UNKNOWN" for strings and 0 for numbers
- Do NOT include subtotals, tax, or discount as line items — only actual products/services`;

export async function POST(request: NextRequest) {
    try {
        const apiKey = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY;

        if (!apiKey) {
            return NextResponse.json(
                { error: 'Gemini API key not configured. Add GEMINI_API_KEY to .env.local' },
                { status: 500 }
            );
        }

        // Read the uploaded image
        const formData = await request.formData();
        const imageFile = formData.get('image') as File | null;

        if (!imageFile) {
            return NextResponse.json(
                { error: 'No image file provided' },
                { status: 400 }
            );
        }

        // Convert image to base64
        const arrayBuffer = await imageFile.arrayBuffer();
        const base64Image = Buffer.from(arrayBuffer).toString('base64');
        const mimeType = imageFile.type || 'image/png';

        let lastError = '';
        let successResponse = null;

        // Try each model in the list
        for (const model of MODELS) {
            console.log(`Attempting OCR with model: ${model}`);
            const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

            let retryCount = 0;
            const maxRetries = 2; // Fewer retries per model since we have multiple models
            const initialDelay = 1000;

            while (retryCount <= maxRetries) {
                try {
                    const response = await fetch(geminiUrl, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            contents: [{
                                parts: [
                                    { text: EXTRACTION_PROMPT },
                                    { inlineData: { mimeType, data: base64Image } }
                                ]
                            }],
                            generationConfig: {
                                temperature: 0.1,
                                maxOutputTokens: 4096,
                            },
                        }),
                    });

                    if (response.ok) {
                        successResponse = await response.json();
                        break; // Success! Break retry loop
                    }

                    // If 404 (Not Found) or 400 (Bad Request), break immediately to try next model
                    // Don't retry these status codes on the same model
                    if (response.status === 404 || response.status === 400) {
                        const errText = await response.text();
                        console.warn(`Model ${model} returned ${response.status}: ${errText}`);
                        lastError = `${model}: ${response.status} - ${errText}`;
                        break; // Break retry loop, move to next model
                    }

                    // Retry on 429 (Rate Limit) or 503 (Service Unavailable)
                    if (response.status === 429 || response.status === 503) {
                        retryCount++;
                        if (retryCount <= maxRetries) {
                            const delay = initialDelay * Math.pow(2, retryCount - 1);
                            console.warn(`Model ${model} rate limited (${response.status}). Retrying in ${delay}ms...`);
                            await new Promise(resolve => setTimeout(resolve, delay));
                            continue;
                        }
                    }

                    // Other errors (500, etc.)
                    const errText = await response.text();
                    lastError = `${model}: ${response.status} - ${errText}`;
                    break; // Move to next model

                } catch (error) {
                    console.warn(`Model ${model} network error: ${error}`);
                    lastError = `${model} network error: ${(error as Error).message}`;
                    retryCount++;
                    if (retryCount <= maxRetries) {
                        await new Promise(resolve => setTimeout(resolve, initialDelay * Math.pow(2, retryCount - 1)));
                    } else {
                        break; // Move to next model
                    }
                }
            }

            if (successResponse) break; // Success! Break model loop
        }

        if (!successResponse) {
            console.error('All Gemini models failed. Last error:', lastError);
            return NextResponse.json(
                { error: `All models failed. Last error: ${lastError}` },
                { status: 502 }
            );
        }

        // Extract the text response from successResponse
        const rawText = successResponse?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!rawText) {
            return NextResponse.json(
                { error: 'No text content in Gemini response' },
                { status: 502 }
            );
        }

        // Parse JSON from response
        let jsonStr = rawText.trim();
        if (jsonStr.startsWith('```')) {
            jsonStr = jsonStr.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
        }

        const invoiceData = JSON.parse(jsonStr);

        // Validate structure
        const result = {
            invoiceNumber: invoiceData.invoiceNumber || 'UNKNOWN',
            date: invoiceData.date || new Date().toISOString().split('T')[0],
            vendorName: invoiceData.vendorName || 'Unknown Vendor',
            lineItems: Array.isArray(invoiceData.lineItems)
                ? invoiceData.lineItems.map((item: any) => ({
                    description: String(item.description || ''),
                    quantity: Number(item.quantity) || 0,
                    unitPrice: Number(item.unitPrice) || 0,
                    total: Number(item.total) || 0,
                }))
                : [],
            totalAmount: Number(invoiceData.totalAmount) || 0,
        };

        return NextResponse.json(result);

    } catch (error) {
        console.error('Invoice extraction fatal error:', error);
        return NextResponse.json(
            { error: `Fatal extraction error: ${(error as Error).message}` },
            { status: 500 }
        );
    }
}
