import Tesseract from 'tesseract.js';

export interface OCRResult {
    text: string;
    confidence: number;
}

/**
 * Aggressively upscale and sharpen an image for Tesseract.
 * Small invoice images need MUCH more resolution for table text
 * to be readable by Tesseract's neural network.
 */
async function enhanceImage(imageFile: File): Promise<string> {
    const bitmap = await createImageBitmap(imageFile);
    const { width, height } = bitmap;

    // Upscale aggressively — small invoices need at least 3000px
    // to make table text readable by Tesseract
    const MIN_DIM = 3000;
    const scale = Math.max(1, MIN_DIM / Math.min(width, height));
    const w = Math.round(width * scale);
    const h = Math.round(height * scale);

    console.log(`OCR: Image ${width}x${height} → ${w}x${h} (scale ${scale.toFixed(1)}x)`);

    const canvas = new OffscreenCanvas(w, h);
    const ctx = canvas.getContext('2d')!;

    // Use high-quality resampling
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();

    // Apply unsharp mask (sharpen) to make text edges crisper
    // This helps Tesseract distinguish characters in small text
    if (scale > 1.5) {
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        // Convert to grayscale for cleaner OCR
        for (let i = 0; i < data.length; i += 4) {
            const gray = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
            data[i] = data[i + 1] = data[i + 2] = gray;
        }

        // Simple unsharp mask: sharpen = original + strength * (original - blurred)
        // We approximate blur by averaging with neighbors
        const copy = new Uint8ClampedArray(data);
        const strength = 1.5;

        for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
                const idx = (y * w + x) * 4;
                // 3x3 average of neighbors
                const blur = (
                    copy[((y - 1) * w + x - 1) * 4] + copy[((y - 1) * w + x) * 4] + copy[((y - 1) * w + x + 1) * 4] +
                    copy[(y * w + x - 1) * 4] + copy[(y * w + x) * 4] + copy[(y * w + x + 1) * 4] +
                    copy[((y + 1) * w + x - 1) * 4] + copy[((y + 1) * w + x) * 4] + copy[((y + 1) * w + x + 1) * 4]
                ) / 9;

                const sharpened = Math.round(copy[idx] + strength * (copy[idx] - blur));
                const val = Math.max(0, Math.min(255, sharpened));
                data[idx] = data[idx + 1] = data[idx + 2] = val;
            }
        }

        ctx.putImageData(imageData, 0, 0);
    }

    const blob = await canvas.convertToBlob({ type: 'image/png' });
    return URL.createObjectURL(blob);
}

/**
 * Perform OCR on an image file using Tesseract.js.
 * Applies aggressive upscaling + sharpening for small images.
 * Runs entirely in the browser — no server or API keys needed.
 */
export async function performOCR(
    imageFile: File,
    onProgress?: (progress: number) => void
): Promise<OCRResult> {
    let enhancedUrl: string | null = null;
    let originalUrl: string | null = null;

    try {
        onProgress?.(5);

        // Enhance the image
        enhancedUrl = await enhanceImage(imageFile);
        onProgress?.(15);

        // Run Tesseract on enhanced image
        const result = await Tesseract.recognize(enhancedUrl, 'eng', {
            logger: (m: { status: string; progress: number }) => {
                if (m.status === 'recognizing text' && onProgress) {
                    onProgress(15 + Math.round(m.progress * 40));
                }
            },
        });

        let text = result.data.text;
        let confidence = result.data.confidence;

        console.log(`OCR Enhanced: confidence=${confidence.toFixed(1)}%, text length=${text.trim().length}`);

        // If enhanced result is poor, also try the original
        if (confidence < 50 || text.trim().split('\n').length < 5) {
            console.log('Enhanced OCR seems poor, also trying original...');
            onProgress?.(60);

            originalUrl = URL.createObjectURL(imageFile);
            const origResult = await Tesseract.recognize(originalUrl, 'eng', {
                logger: (m: { status: string; progress: number }) => {
                    if (m.status === 'recognizing text' && onProgress) {
                        onProgress(60 + Math.round(m.progress * 35));
                    }
                },
            });

            console.log(`OCR Original: confidence=${origResult.data.confidence.toFixed(1)}%, text length=${origResult.data.text.trim().length}`);

            // Use whichever produced more text (more lines = more data extracted)
            const enhancedLines = text.trim().split('\n').length;
            const origLines = origResult.data.text.trim().split('\n').length;

            if (origLines > enhancedLines || origResult.data.confidence > confidence + 10) {
                text = origResult.data.text;
                confidence = origResult.data.confidence;
                console.log('Using original image result');
            } else {
                console.log('Using enhanced image result');
            }
        }

        onProgress?.(100);

        return { text, confidence };
    } finally {
        if (enhancedUrl) URL.revokeObjectURL(enhancedUrl);
        if (originalUrl) URL.revokeObjectURL(originalUrl);
    }
}
