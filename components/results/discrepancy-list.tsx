'use client';

import React from 'react';
import { Discrepancy } from '@/types/invoice';
import { Card, CardHeader, CardTitle, CardBody } from '@/components/ui/card';
import Badge, { getDiscrepancyBadgeVariant } from '@/components/ui/badge';

interface DiscrepancyListProps {
    discrepancies: Discrepancy[];
}

export default function DiscrepancyList({ discrepancies }: DiscrepancyListProps) {
    if (discrepancies.length === 0) {
        return (
            <Card className="border-green-200 bg-green-50">
                <CardBody className="text-center py-10">
                    <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
                        <svg className="w-7 h-7 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-green-700 mb-1">Perfect Match</h3>
                    <p className="text-sm text-green-600">
                        No discrepancies found. Invoice and Excel data match perfectly.
                    </p>
                </CardBody>
            </Card>
        );
    }

    const groupedDiscrepancies = {
        missing: discrepancies.filter(d => d.type === 'missing'),
        extra: discrepancies.filter(d => d.type === 'extra'),
        mismatch: discrepancies.filter(d => {
            return d.type === 'amount_mismatch' ||
                d.type === 'quantity_mismatch' ||
                d.type === 'description_mismatch';
        }),
    };

    return (
        <Card className="border-red-100">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle className="text-red-600">
                        {discrepancies.length} Discrepanc{discrepancies.length > 1 ? 'ies' : 'y'} Found
                    </CardTitle>
                    <Badge variant="error">{discrepancies.length}</Badge>
                </div>
            </CardHeader>
            <CardBody>
                <div className="space-y-6">
                    {groupedDiscrepancies.missing.length > 0 && (
                        <div>
                            <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                                <svg className="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                </svg>
                                Missing in Excel ({groupedDiscrepancies.missing.length})
                            </h4>
                            <div className="space-y-2">
                                {groupedDiscrepancies.missing.map((d, idx) => (
                                    <div key={idx} className="p-3 rounded-lg bg-red-50 border border-red-100">
                                        <p className="text-sm font-medium text-gray-800">{d.message}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {groupedDiscrepancies.extra.length > 0 && (
                        <div>
                            <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                                <svg className="w-5 h-5 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
                                </svg>
                                Extra in Excel ({groupedDiscrepancies.extra.length})
                            </h4>
                            <div className="space-y-2">
                                {groupedDiscrepancies.extra.map((d, idx) => (
                                    <div key={idx} className="p-3 rounded-lg bg-amber-50 border border-amber-100">
                                        <p className="text-sm font-medium text-gray-800">{d.message}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {groupedDiscrepancies.mismatch.length > 0 && (
                        <div>
                            <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                                <svg className="w-5 h-5 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                </svg>
                                Value Mismatches ({groupedDiscrepancies.mismatch.length})
                            </h4>
                            <div className="space-y-2">
                                {groupedDiscrepancies.mismatch.map((d, idx) => (
                                    <div key={idx} className="p-3 rounded-lg bg-amber-50 border border-amber-100">
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex-1">
                                                <p className="text-sm font-medium text-gray-800 mb-1">{d.message}</p>
                                                {d.type !== 'description_mismatch' && (
                                                    <div className="flex gap-4 text-xs">
                                                        <span className="text-gray-500">
                                                            Invoice: <span className="font-medium text-gray-800">{d.invoiceValue}</span>
                                                        </span>
                                                        <span className="text-gray-500">
                                                            Excel: <span className="font-medium text-gray-800">{d.excelValue}</span>
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                            <Badge variant={getDiscrepancyBadgeVariant(d.type)}>
                                                {d.type.replace('_', ' ')}
                                            </Badge>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </CardBody>
        </Card>
    );
}
