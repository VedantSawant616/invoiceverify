'use client';

import React, { useState, useCallback } from 'react';
import { useToast } from '@/components/ui/toast';
import Button from '@/components/ui/button';

interface InvoiceUploaderProps {
    onUploadComplete: (file: File) => void;
}

export default function InvoiceUploader({ onUploadComplete }: InvoiceUploaderProps) {
    const [isDragging, setIsDragging] = useState(false);
    const [preview, setPreview] = useState<string | null>(null);
    const [file, setFile] = useState<File | null>(null);
    const { addToast } = useToast();

    const validateFile = (file: File): boolean => {
        const validTypes = ['image/png', 'image/jpeg', 'image/jpg'];
        const maxSize = 10 * 1024 * 1024;
        if (!validTypes.includes(file.type)) {
            addToast('error', 'Invalid file type. Please upload a PNG or JPG image of the invoice.');
            return false;
        }
        if (file.size > maxSize) {
            addToast('error', 'File size exceeds 10MB limit.');
            return false;
        }
        return true;
    };

    const handleFile = useCallback((file: File) => {
        if (!validateFile(file)) return;
        setFile(file);
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onloadend = () => setPreview(reader.result as string);
            reader.readAsDataURL(file);
        } else {
            setPreview(null);
        }
        addToast('success', 'Invoice uploaded successfully!');
        onUploadComplete(file);
    }, [addToast, onUploadComplete]);

    const handleDragEnter = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); };
    const handleDragLeave = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); };
    const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); };
    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault(); e.stopPropagation(); setIsDragging(false);
        const files = e.dataTransfer.files;
        if (files && files.length > 0) handleFile(files[0]);
    };
    const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (files && files.length > 0) handleFile(files[0]);
    };

    return (
        <div
            className={`border-2 border-dashed rounded-xl p-8 transition-all cursor-pointer ${isDragging
                ? 'border-indigo-400 bg-indigo-50'
                : 'border-gray-200 hover:border-indigo-300 hover:bg-gray-50'
                }`}
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
            <input
                type="file"
                id="invoice-upload"
                className="hidden"
                accept="image/png,image/jpeg,image/jpg,application/pdf"
                onChange={handleFileInput}
            />
            {!preview && !file && (
                <label htmlFor="invoice-upload" className="flex flex-col items-center cursor-pointer py-4">
                    <div className="w-14 h-14 rounded-full bg-indigo-50 flex items-center justify-center mb-4">
                        <svg className="w-7 h-7 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                    </div>
                    <p className="text-sm font-semibold text-gray-700 mb-1">Click to upload or drag and drop</p>
                    <p className="text-xs text-gray-400">PNG, JPG or PDF — max 10MB</p>
                </label>
            )}
            {preview && (
                <div className="space-y-4">
                    <img src={preview} alt="Preview" className="max-w-full max-h-52 mx-auto rounded-lg border border-gray-200 shadow-sm" />
                    <div className="flex justify-center">
                        <Button variant="outline" size="sm" onClick={() => { setPreview(null); setFile(null); }}>Remove</Button>
                    </div>
                </div>
            )}
            {file && !preview && (
                <div className="text-center py-2">
                    <div className="w-14 h-14 rounded-full bg-indigo-50 flex items-center justify-center mx-auto mb-4">
                        <svg className="w-7 h-7 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                    </div>
                    <p className="text-sm font-semibold text-gray-700 mb-0.5">{file.name}</p>
                    <p className="text-xs text-gray-400 mb-3">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    <Button variant="outline" size="sm" onClick={() => { setPreview(null); setFile(null); }}>Remove</Button>
                </div>
            )}
        </div>
    );
}
