'use client';

import React from 'react';
import { ExcelRow } from '@/types/invoice';
import { Card, CardHeader, CardTitle, CardBody } from '@/components/ui/card';

interface ExcelDisplayProps {
    data: ExcelRow[];
}

export default function ExcelDisplay({ data }: ExcelDisplayProps) {
    const totalAmount = data.reduce((sum, row) => sum + row.total, 0);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Excel Data</CardTitle>
                <p className="text-sm text-gray-500 mt-1">
                    {data.length} item{data.length !== 1 ? 's' : ''} found
                </p>
            </CardHeader>
            <CardBody>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-gray-100">
                                <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Description</th>
                                <th className="text-right py-2.5 px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Qty</th>
                                <th className="text-right py-2.5 px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Unit Price</th>
                                <th className="text-right py-2.5 px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.map((row, idx) => (
                                <tr key={idx} className="border-b border-gray-50">
                                    <td className="py-3 px-3 text-sm text-gray-700">{row.description}</td>
                                    <td className="py-3 px-3 text-sm text-right text-gray-700">{row.quantity}</td>
                                    <td className="py-3 px-3 text-sm text-right text-gray-700">${row.unitPrice.toFixed(2)}</td>
                                    <td className="py-3 px-3 text-sm text-right font-medium text-gray-900">${row.total.toFixed(2)}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            <tr>
                                <td colSpan={3} className="py-3 px-3 text-right font-semibold text-gray-900">Total:</td>
                                <td className="py-3 px-3 text-right font-bold text-lg text-indigo-600">${totalAmount.toFixed(2)}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </CardBody>
        </Card>
    );
}
