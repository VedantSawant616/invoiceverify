'use client';

import React from 'react';
import { InvoiceData } from '@/types/invoice';
import { Card, CardHeader, CardTitle, CardBody } from '@/components/ui/card';

interface InvoiceDisplayProps {
    data: InvoiceData;
}

export default function InvoiceDisplay({ data }: InvoiceDisplayProps) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Extracted Invoice Data</CardTitle>
                <div className="grid grid-cols-3 gap-4 mt-4 text-sm">
                    <div>
                        <p className="text-gray-400 text-xs uppercase tracking-wider">Invoice #</p>
                        <p className="font-semibold text-gray-900 mt-0.5">{data.invoiceNumber}</p>
                    </div>
                    <div>
                        <p className="text-gray-400 text-xs uppercase tracking-wider">Date</p>
                        <p className="font-semibold text-gray-900 mt-0.5">{data.date}</p>
                    </div>
                    <div>
                        <p className="text-gray-400 text-xs uppercase tracking-wider">Vendor</p>
                        <p className="font-semibold text-gray-900 mt-0.5">{data.vendorName}</p>
                    </div>
                </div>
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
                            {data.lineItems.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="py-8 text-center text-sm text-gray-400">
                                        No line items detected. Try uploading a clearer image.
                                    </td>
                                </tr>
                            ) : data.lineItems.map((item, idx) => (
                                <tr key={idx} className="border-b border-gray-50">
                                    <td className="py-3 px-3 text-sm text-gray-700">{item.description}</td>
                                    <td className="py-3 px-3 text-sm text-right text-gray-700">{item.quantity}</td>
                                    <td className="py-3 px-3 text-sm text-right text-gray-700">${item.unitPrice.toFixed(2)}</td>
                                    <td className="py-3 px-3 text-sm text-right font-medium text-gray-900">${item.total.toFixed(2)}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            <tr>
                                <td colSpan={3} className="py-3 px-3 text-right font-semibold text-gray-900">Total:</td>
                                <td className="py-3 px-3 text-right font-bold text-lg text-indigo-600">${data.totalAmount.toFixed(2)}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </CardBody>
        </Card>
    );
}
