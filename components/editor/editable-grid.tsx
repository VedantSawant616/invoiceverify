'use client';

import React, { useState } from 'react';
import { ExcelRow } from '@/types/invoice';
import { Card, CardHeader, CardTitle, CardBody, CardFooter } from '@/components/ui/card';
import Button from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { exportToExcel } from '@/lib/excel-exporter';

interface EditableGridProps {
    initialData: ExcelRow[];
    onSave: (data: ExcelRow[]) => void;
}

export default function EditableGrid({ initialData, onSave }: EditableGridProps) {
    const [data, setData] = useState<ExcelRow[]>(initialData);
    const [editedCells, setEditedCells] = useState<Set<string>>(new Set());
    const { addToast } = useToast();

    const handleCellChange = (rowIndex: number, field: keyof ExcelRow, value: string) => {
        const newData = [...data];
        const cellKey = `${rowIndex}-${field}`;
        if (field === 'description') {
            newData[rowIndex][field] = value;
        } else {
            newData[rowIndex][field] = parseFloat(value) || 0;
            if (field === 'quantity' || field === 'unitPrice') {
                newData[rowIndex].total = newData[rowIndex].quantity * newData[rowIndex].unitPrice;
            }
        }
        setData(newData);
        setEditedCells(prev => new Set([...prev, cellKey]));
    };

    const handleSave = () => {
        onSave(data);
        addToast('success', 'Changes saved successfully!');
        setEditedCells(new Set());
    };

    const handleExport = () => {
        exportToExcel(data, 'verified_invoice');
        addToast('success', 'Excel file exported successfully!');
    };

    const isCellEdited = (rowIndex: number, field: string) => editedCells.has(`${rowIndex}-${field}`);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Edit Excel Data</CardTitle>
                <p className="text-sm text-gray-500 mt-1">
                    Click on any cell to edit. Changes are highlighted in blue.
                </p>
            </CardHeader>
            <CardBody>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-gray-100">
                                <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Description</th>
                                <th className="text-right py-2.5 px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Quantity</th>
                                <th className="text-right py-2.5 px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Unit Price</th>
                                <th className="text-right py-2.5 px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.map((row, rowIndex) => (
                                <tr key={rowIndex} className="border-b border-gray-50">
                                    <td className="py-2 px-3">
                                        <input
                                            type="text"
                                            value={row.description}
                                            onChange={(e) => handleCellChange(rowIndex, 'description', e.target.value)}
                                            className={`w-full bg-transparent border rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all ${isCellEdited(rowIndex, 'description')
                                                    ? 'border-indigo-400 bg-indigo-50'
                                                    : 'border-gray-200'
                                                }`}
                                        />
                                    </td>
                                    <td className="py-2 px-3">
                                        <input
                                            type="number"
                                            value={row.quantity}
                                            onChange={(e) => handleCellChange(rowIndex, 'quantity', e.target.value)}
                                            className={`w-full bg-transparent border rounded-lg px-2.5 py-1.5 text-sm text-right focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all ${isCellEdited(rowIndex, 'quantity')
                                                    ? 'border-indigo-400 bg-indigo-50'
                                                    : 'border-gray-200'
                                                }`}
                                        />
                                    </td>
                                    <td className="py-2 px-3">
                                        <input
                                            type="number"
                                            step="0.01"
                                            value={row.unitPrice}
                                            onChange={(e) => handleCellChange(rowIndex, 'unitPrice', e.target.value)}
                                            className={`w-full bg-transparent border rounded-lg px-2.5 py-1.5 text-sm text-right focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all ${isCellEdited(rowIndex, 'unitPrice')
                                                    ? 'border-indigo-400 bg-indigo-50'
                                                    : 'border-gray-200'
                                                }`}
                                        />
                                    </td>
                                    <td className="py-2 px-3">
                                        <input
                                            type="number"
                                            step="0.01"
                                            value={row.total.toFixed(2)}
                                            onChange={(e) => handleCellChange(rowIndex, 'total', e.target.value)}
                                            className={`w-full bg-transparent border rounded-lg px-2.5 py-1.5 text-sm text-right font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all ${isCellEdited(rowIndex, 'total')
                                                    ? 'border-indigo-400 bg-indigo-50'
                                                    : 'border-gray-200'
                                                }`}
                                        />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </CardBody>
            <CardFooter className="flex gap-3 justify-end">
                <Button variant="secondary" onClick={handleSave}>Save Changes</Button>
                <Button variant="primary" onClick={handleExport}>Export to Excel</Button>
            </CardFooter>
        </Card>
    );
}
