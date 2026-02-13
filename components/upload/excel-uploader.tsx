'use client';

import React, { useState, useCallback } from 'react';
import { useToast } from '@/components/ui/toast';
import Button from '@/components/ui/button';

interface ExcelUploaderProps {
    onUploadComplete: (file: File) => void;
}

export default function ExcelUploader({ onUploadComplete }: ExcelUploaderProps) {
    const [isDragging, setIsDragging] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const { addToast } = useToast();

    const validateFile = (file: File): boolean => {
        const validExtensions = ['.xlsx', '.xls'];
        const fileName = file.name.toLowerCase();
        const maxSize = 5 * 1024 * 1024;
        if (!validExtensions.some(ext => fileName.endsWith(ext))) {
            addToast('error', 'Invalid file type. Please upload .xlsx or .xls.');
            return false;
        }
        if (file.size > maxSize) {
            addToast('error', 'File size exceeds 5MB limit.');
            return false;
        }
        return true;
    };

    const handleFile = useCallback((file: File) => {
        if (!validateFile(file)) return;
        setFile(file);
        addToast('success', 'Excel file uploaded successfully!');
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
                id="excel-upload"
                className="hidden"
                accept=".xlsx,.xls"
                onChange={handleFileInput}
            />
            {!file && (
                <label htmlFor="excel-upload" className="flex flex-col items-center cursor-pointer py-4">
                    <div className="w-14 h-14 rounded-full bg-indigo-50 flex items-center justify-center mb-4">
                        <svg className="w-7 h-7 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                    </div>
                    <p className="text-sm font-semibold text-gray-700 mb-1">Click to upload or drag and drop</p>
                    <p className="text-xs text-gray-400">XLSX or XLS — max 5MB</p>
                </label>
            )}
            {file && (
                <div className="text-center py-2">
                    <div className="w-14 h-14 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-4">
                        <svg className="w-7 h-7 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    </div>
                    <p className="text-sm font-semibold text-gray-700 mb-0.5">{file.name}</p>
                    <p className="text-xs text-gray-400 mb-3">{(file.size / 1024).toFixed(1)} KB</p>
                    <Button variant="outline" size="sm" onClick={() => setFile(null)}>Remove</Button>
                </div>
            )}
        </div>
    );
}
