'use client'

import React, { useState, useEffect } from 'react'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useEditInvoiceRefundAmount } from '../../hooks/use-invoice-payments'
import type { InvoiceRefund } from '../../types/invoice'
import { formatCurrency } from '@/lib/utils/currency'

interface EditRefundAmountDialogProps {
    refund: InvoiceRefund | null
    onClose: () => void
    invoiceNumber: string
    /** amount_paid minus all OTHER active refunds: the most this refund can be */
    maxAmount: number
}

export function EditRefundAmountDialog({
    refund,
    onClose,
    invoiceNumber,
    maxAmount,
}: EditRefundAmountDialogProps) {
    const [amount, setAmount] = useState('')
    const [editReason, setEditReason] = useState('')
    const editRefund = useEditInvoiceRefundAmount()

    useEffect(() => {
        if (refund) {
            setAmount(refund.amount.toFixed(2))
            setEditReason('')
        }
    }, [refund])

    const amountValue = parseFloat(amount) || 0
    const exceedsMax = amountValue > 0 && (amountValue - maxAmount) > 0.01
    const unchanged = !!refund && Math.abs(amountValue - refund.amount) < 0.005
    const isValid = amountValue > 0 && !exceedsMax && !unchanged && !editRefund.isPending

    const handleClose = () => {
        if (!editRefund.isPending) onClose()
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!refund || !isValid) return
        try {
            await editRefund.mutateAsync({
                invoiceNumber,
                refundId: refund.id,
                newAmount: amountValue,
                editReason: editReason.trim() || undefined,
            })
            onClose()
        } catch {
            // Error handled by hook toast
        }
    }

    return (
        <Dialog open={!!refund} onOpenChange={(open) => !open && handleClose()}>
            <DialogContent className="sm:max-w-[440px] bg-popover dark:bg-[#0d0d0d] border-border dark:border-[#2a2a2a]">
                <DialogHeader>
                    <DialogTitle>Edit Refund Amount</DialogTitle>
                    <DialogDescription>
                        Current amount: {refund ? formatCurrency(refund.amount) : '-'}. Maximum allowed:{' '}
                        {formatCurrency(maxAmount)}. The original refund is kept in the history.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} noValidate>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="edit-refund-amount">New amount *</Label>
                            <Input
                                id="edit-refund-amount"
                                type="number"
                                step="0.01"
                                min="0.01"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                autoFocus
                            />
                            {exceedsMax && (
                                <p className="text-sm text-red-600 dark:text-red-400">
                                    Amount cannot exceed {formatCurrency(maxAmount)} (amount paid minus other refunds)
                                </p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="edit-refund-reason">Reason for change</Label>
                            <Input
                                id="edit-refund-reason"
                                value={editReason}
                                onChange={(e) => setEditReason(e.target.value)}
                                placeholder="e.g. Typo when entering amount"
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={handleClose} disabled={editRefund.isPending}>
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={!isValid}
                            className="bg-orange-600 hover:bg-orange-700 text-white"
                        >
                            {editRefund.isPending ? 'Saving...' : 'Save Amount'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
