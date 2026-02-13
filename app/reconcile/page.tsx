'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { InvoiceData, ExcelRow, ReconciliationResult } from '@/types/invoice';
import { extractInvoiceData, InvoiceExtractionResult } from '@/lib/gemini';
import { parseExcelFile } from '@/lib/excel-parser';
import { reconcileData } from '@/lib/reconciliation';
import { useToast } from '@/components/ui/toast';
import Button from '@/components/ui/button';
import InvoiceUploader from '@/components/upload/invoice-uploader';
import ExcelUploader from '@/components/upload/excel-uploader';
import InvoiceDisplay from '@/components/results/invoice-display';
import ExcelDisplay from '@/components/results/excel-display';
import DiscrepancyList from '@/components/results/discrepancy-list';
import EditableGrid from '@/components/editor/editable-grid';

type Step = 'upload-invoice' | 'upload-excel' | 'view-results' | 'edit-excel';

const STEPS = [
    { id: 'upload-invoice', label: 'Upload Invoice', num: 1 },
    { id: 'upload-excel', label: 'Upload Excel', num: 2 },
    { id: 'view-results', label: 'Results', num: 3 },
] as const;

export default function ReconcilePage() {
    const [currentStep, setCurrentStep] = useState<Step>('upload-invoice');
    const [invoiceFile, setInvoiceFile] = useState<File | null>(null);
    const [excelFile, setExcelFile] = useState<File | null>(null);
    const [invoiceData, setInvoiceData] = useState<InvoiceData | null>(null);
    const [rawOcrText, setRawOcrText] = useState<string>('');
    const [ocrConfidence, setOcrConfidence] = useState<number>(0);
    const [excelData, setExcelData] = useState<ExcelRow[] | null>(null);
    const [reconciliationResult, setReconciliationResult] = useState<ReconciliationResult | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [ocrProgress, setOcrProgress] = useState(0);
    const [showRawText, setShowRawText] = useState(false);
    const { addToast } = useToast();

    const handleInvoiceUpload = async (file: File) => {
        setInvoiceFile(file);
        setIsProcessing(true);
        setOcrProgress(0);
        try {
            const result = await extractInvoiceData(file, (p) => setOcrProgress(p));
            setInvoiceData(result.data);
            setRawOcrText(result.rawOcrText);
            setOcrConfidence(result.ocrConfidence);
            if (result.data.lineItems.length === 0) {
                addToast('warning', 'No line items detected. Check raw OCR text below for details.');
            } else {
                addToast('success', `Extracted ${result.data.lineItems.length} line item(s) successfully!`);
            }
        } catch (error) {
            console.error('Invoice extraction error:', error);
            addToast('error', `Failed to extract invoice data: ${(error as Error).message}`);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleExcelUpload = async (file: File) => {
        setExcelFile(file);
        setIsProcessing(true);
        try {
            const parsed = await parseExcelFile(file);
            setExcelData(parsed);
            addToast('success', 'Excel data parsed successfully!');
        } catch (error) {
            console.error('Excel parsing error:', error);
            addToast('error', `Failed to parse Excel file: ${(error as Error).message}`);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleCompare = () => {
        if (!invoiceData || !excelData) return;
        setIsProcessing(true);
        try {
            const result = reconcileData(invoiceData, excelData);
            setReconciliationResult(result);
            setCurrentStep('view-results');
            if (result.matched) {
                addToast('success', 'Perfect match! No discrepancies found.');
            } else {
                addToast('warning', `Found ${result.discrepancies.length} discrepancy(ies)`);
            }
        } catch (error) {
            console.error('Reconciliation error:', error);
            addToast('error', 'Failed to compare data');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleEditComplete = (updatedData: ExcelRow[]) => setExcelData(updatedData);

    const handleReCheck = () => {
        if (!invoiceData || !excelData) return;
        const result = reconcileData(invoiceData, excelData);
        setReconciliationResult(result);
        if (result.matched) {
            addToast('success', 'All discrepancies resolved!');
            setCurrentStep('view-results');
        } else {
            addToast('warning', `Still ${result.discrepancies.length} discrepancy(ies) remaining`);
        }
    };

    const handleStartOver = () => {
        setCurrentStep('upload-invoice');
        setInvoiceFile(null);
        setExcelFile(null);
        setInvoiceData(null);
        setRawOcrText('');
        setOcrConfidence(0);
        setExcelData(null);
        setReconciliationResult(null);
        setShowRawText(false);
    };

    const getStepStatus = (stepId: string) => {
        const stepOrder = ['upload-invoice', 'upload-excel', 'view-results'];
        const currentIdx = stepOrder.indexOf(currentStep === 'edit-excel' ? 'view-results' : currentStep);
        const stepIdx = stepOrder.indexOf(stepId);
        if (stepIdx < currentIdx) return 'complete';
        if (stepIdx === currentIdx) return 'active';
        return 'pending';
    };

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-6 lg:px-8">
                    <div className="h-16 flex items-center justify-between">
                        <Link href="/" className="flex items-center gap-3">
                            <span className="text-xl font-bold text-gray-900 tracking-tight">InvoiceVerify</span>
                        </Link>
                        <div className="flex items-center gap-3">
                            <Button variant="ghost" size="sm" onClick={handleStartOver}>
                                Start Over
                            </Button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Progress Bar */}
            <div className="bg-white border-b border-gray-100">
                <div className="max-w-3xl mx-auto px-6 py-4">
                    <div className="flex items-center">
                        {STEPS.map((step, idx) => {
                            const status = getStepStatus(step.id);
                            return (
                                <React.Fragment key={step.id}>
                                    <div className="flex items-center gap-2.5">
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-all ${status === 'complete' ? 'bg-green-500 text-white' :
                                            status === 'active' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' :
                                                'bg-gray-100 text-gray-400'
                                            }`}>
                                            {status === 'complete' ? (
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                                                </svg>
                                            ) : step.num}
                                        </div>
                                        <span className={`text-sm font-medium hidden sm:block ${status === 'active' ? 'text-gray-900' :
                                            status === 'complete' ? 'text-green-600' :
                                                'text-gray-400'
                                            }`}>{step.label}</span>
                                    </div>
                                    {idx < STEPS.length - 1 && (
                                        <div className={`flex-1 h-0.5 mx-4 rounded ${getStepStatus(STEPS[idx + 1].id) !== 'pending' ? 'bg-green-400' : 'bg-gray-100'
                                            }`}></div>
                                    )}
                                </React.Fragment>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Content */}
            <main className="max-w-3xl mx-auto px-6 py-10">
                {/* Step 1: Upload Invoice */}
                {currentStep === 'upload-invoice' && (
                    <div className="animate-fade-in-up">
                        <div className="mb-6">
                            <h2 className="text-2xl font-bold text-gray-900 mb-1">Upload Invoice</h2>
                            <p className="text-gray-500">Upload a photo or PDF of your invoice for OCR extraction</p>
                        </div>
                        <InvoiceUploader onUploadComplete={handleInvoiceUpload} />
                        {isProcessing && (
                            <div className="flex flex-col items-center justify-center py-12 gap-3">
                                <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent"></div>
                                <span className="text-sm text-gray-500">Scanning invoice... {ocrProgress}%</span>
                                <div className="w-48 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                                        style={{ width: `${ocrProgress}%` }}
                                    ></div>
                                </div>
                            </div>
                        )}
                        {invoiceData && !isProcessing && (
                            <div className="space-y-5 mt-6">
                                <InvoiceDisplay data={invoiceData} />

                                {/* Raw OCR text debug panel */}
                                <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                                    <button
                                        onClick={() => setShowRawText(!showRawText)}
                                        className="w-full flex items-center justify-between px-5 py-3 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
                                    >
                                        <span>Raw OCR Text (confidence: {ocrConfidence.toFixed(1)}%)</span>
                                        <svg className={`w-4 h-4 transition-transform ${showRawText ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                        </svg>
                                    </button>
                                    {showRawText && (
                                        <pre className="px-5 pb-4 text-xs text-gray-500 whitespace-pre-wrap font-mono max-h-64 overflow-y-auto bg-gray-50 border-t border-gray-100">
                                            {rawOcrText || 'No text extracted'}
                                        </pre>
                                    )}
                                </div>

                                <div className="flex justify-end">
                                    <Button onClick={() => setCurrentStep('upload-excel')}>Continue →</Button>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Step 2: Upload Excel */}
                {currentStep === 'upload-excel' && (
                    <div className="animate-fade-in-up">
                        <div className="mb-6">
                            <h2 className="text-2xl font-bold text-gray-900 mb-1">Upload Excel File</h2>
                            <p className="text-gray-500">Upload your spreadsheet data for comparison</p>
                        </div>
                        <ExcelUploader onUploadComplete={handleExcelUpload} />
                        {isProcessing && (
                            <div className="flex items-center justify-center py-12">
                                <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent"></div>
                                <span className="ml-3 text-sm text-gray-500">Parsing Excel data...</span>
                            </div>
                        )}
                        {excelData && !isProcessing && (
                            <div className="space-y-5 mt-6">
                                <ExcelDisplay data={excelData} />
                                <div className="flex justify-between">
                                    <Button variant="outline" onClick={() => setCurrentStep('upload-invoice')}>← Back</Button>
                                    <Button onClick={handleCompare} loading={isProcessing}>Compare Data</Button>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Step 3: Results */}
                {currentStep === 'view-results' && reconciliationResult && (
                    <div className="animate-fade-in-up">
                        <div className="mb-6">
                            <h2 className="text-2xl font-bold text-gray-900 mb-1">Reconciliation Results</h2>
                            <p className="text-gray-500">Review the comparison between invoice and Excel data</p>
                        </div>

                        {/* Stats */}
                        <div className="grid grid-cols-3 gap-4 mb-6">
                            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm text-center">
                                <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-1">Invoice Items</p>
                                <p className="text-2xl font-bold text-gray-900">{reconciliationResult.summary.totalInvoiceItems}</p>
                            </div>
                            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm text-center">
                                <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-1">Excel Items</p>
                                <p className="text-2xl font-bold text-gray-900">{reconciliationResult.summary.totalExcelItems}</p>
                            </div>
                            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm text-center">
                                <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-1">Issues Found</p>
                                <p className={`text-2xl font-bold ${reconciliationResult.summary.totalDiscrepancies === 0 ? 'text-green-500' : 'text-red-500'
                                    }`}>{reconciliationResult.summary.totalDiscrepancies}</p>
                            </div>
                        </div>

                        <DiscrepancyList discrepancies={reconciliationResult.discrepancies} />

                        <div className="flex justify-between mt-6">
                            <Button variant="outline" onClick={() => setCurrentStep('upload-excel')}>← Back</Button>
                            {reconciliationResult.discrepancies.length > 0 && (
                                <Button onClick={() => setCurrentStep('edit-excel')}>Fix Errors</Button>
                            )}
                        </div>
                    </div>
                )}

                {/* Step 4: Edit */}
                {currentStep === 'edit-excel' && excelData && (
                    <div className="animate-fade-in-up">
                        <div className="mb-6">
                            <h2 className="text-2xl font-bold text-gray-900 mb-1">Fix Discrepancies</h2>
                            <p className="text-gray-500">Edit cells directly to correct errors, then re-check</p>
                        </div>
                        <EditableGrid initialData={excelData} onSave={handleEditComplete} />
                        <div className="flex justify-between mt-6">
                            <Button variant="outline" onClick={() => setCurrentStep('view-results')}>← Back</Button>
                            <Button onClick={handleReCheck}>Re-check</Button>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
