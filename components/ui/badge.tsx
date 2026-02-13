import React from 'react';
import { DiscrepancyType } from '@/types/invoice';

export interface BadgeProps {
    children: React.ReactNode;
    variant?: 'default' | 'success' | 'warning' | 'error' | 'info';
    className?: string;
}

export default function Badge({ children, variant = 'default', className = '' }: BadgeProps) {
    const baseStyles = 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium';

    const variants = {
        default: 'bg-gray-100 text-gray-600',
        success: 'bg-green-50 text-green-700 border border-green-200',
        warning: 'bg-amber-50 text-amber-700 border border-amber-200',
        error: 'bg-red-50 text-red-700 border border-red-200',
        info: 'bg-indigo-50 text-indigo-700 border border-indigo-200',
    };

    return (
        <span className={`${baseStyles} ${variants[variant]} ${className}`}>
            {children}
        </span>
    );
}

export function getDiscrepancyBadgeVariant(type: DiscrepancyType): BadgeProps['variant'] {
    switch (type) {
        case 'missing':
        case 'extra':
            return 'error';
        case 'amount_mismatch':
        case 'quantity_mismatch':
            return 'warning';
        case 'description_mismatch':
            return 'info';
        default:
            return 'default';
    }
}
