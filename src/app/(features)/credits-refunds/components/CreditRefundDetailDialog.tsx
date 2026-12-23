'use client'

import React, { useState, useEffect } from 'react'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { formatCurrency } from '@/lib/utils/currency'
import { formatDate } from '@/lib/utils/date'
import { CreditsRefundsService } from '../lib/credits-refunds-service'
import { creditsRefundsKeys } from '../data/keys'
import {
    isValidStatusTransition,
    getValidNextStatuses,
} from '../lib/validations/credit-refund-schema'
import type {
    CreditRefundItem,
    CreditRefundStatus,
    CreditRefundHistoryEntry,
    UpdateCreditRefundRequest,
} from '../types/credits-refunds'
import {
    DollarSign,
    Building2,
    FileText,
    Calendar,
    StickyNote,
    CheckCircle2,
    FileCheck,
    Loader2,
    History,
    Pencil,
    Archive,
    Lock,
} from 'lucide-react'

interface CreditRefundDetailDialogProps {
    creditRefund: CreditRefundItem | null
    isOpen: boolean
    onClose: () => void
    onUpdated?: () => void
    shopId?: string
}

interface EditForm {
    amount: string
    refund_date: string
    reason: string
    description: string
    part_number: string
    invoice_number: string
    notes: string
}

function toEditForm(item: CreditRefundItem): EditForm {
    return {
        amount: Number(item.amount).toFixed(2),
        refund_date: (item.refund_date || '').split('T')[0],
        reason: item.reason || '',
        description: item.description || '',
        part_number: item.part_number || '',
        invoice_number: item.invoice_number || '',
        notes: item.notes || '',
    }
}

const HISTORY_FIELD_LABELS: Record<string, string> = {
    amount: 'Amount',
    refund_date: 'Date',
    reason: 'Reason',
    description: 'Description',
    part_number: 'Part #',
    invoice_number: 'Invoice #',
    notes: 'Notes',
    status: 'Status',
}

function describeHistoryChanges(entry: CreditRefundHistoryEntry): string[] {
    if (!entry.old_values || !entry.new_values) return []
    const changes: string[] = []
    for (const [field, label] of Object.entries(HISTORY_FIELD_LABELS)) {
        if (!(field in entry.new_values)) continue
        const before = entry.old_values[field] ?? ''
        const after = entry.new_values[field] ?? ''
        if (String(before) === String(after)) continue
        if (field === 'amount') {
            changes.push(`${label}: ${formatCurrency(Number(before))} → ${formatCurrency(Number(after))}`)
        } else {
            changes.push(`${label}: ${before || '—'} → ${after || '—'}`)
        }
    }
    return changes
}

export function CreditRefundDetailDialog({
    creditRefund,
    isOpen,
    onClose,
    onUpdated,
    shopId = '',
}: CreditRefundDetailDialogProps) {
    const queryClient = useQueryClient()
    const [statusToSet, setStatusToSet] = useState<CreditRefundStatus | null>(null)
    const [isEditing, setIsEditing] = useState(false)
    const [confirmArchive, setConfirmArchive] = useState(false)
    const [form, setForm] = useState<EditForm | null>(null)
    const [formError, setFormError] = useState('')

    const { data: creditRefundData } = useQuery({
        queryKey: creditsRefundsKeys.detail(shopId, creditRefund?.id ?? ''),
        queryFn: () =>
            CreditsRefundsService.getCreditRefund(creditRefund!.id, shopId),
        enabled: isOpen && !!creditRefund?.id && !!shopId,
    })
    const displayCreditRefund = creditRefundData ?? creditRefund

    const historyKey = ['creditsRefunds', 'history', creditRefund?.id]
    const { data: history = [] } = useQuery({
        queryKey: historyKey,
        queryFn: () =>
            CreditsRefundsService.getHistory(creditRefund!.id, shopId),
        enabled: isOpen && !!creditRefund?.id && !!shopId,
    })

    const invalidate = () => {
        queryClient.invalidateQueries({ queryKey: creditsRefundsKeys.all(shopId) })
        if (creditRefund?.id) {
            queryClient.invalidateQueries({
                queryKey: creditsRefundsKeys.detail(shopId, creditRefund.id),
            })
        }
        queryClient.invalidateQueries({ queryKey: historyKey })
        onUpdated?.()
    }

    const updateMutation = useMutation({
        mutationFn: ({ id, data }: { id: string; data: UpdateCreditRefundRequest }) =>
            CreditsRefundsService.updateCreditRefund(id, shopId, data),
        onSuccess: (_result, variables) => {
            invalidate()
            setStatusToSet(null)
            if (!variables.data.status) {
                setIsEditing(false)
                toast.success('Credit/refund updated')
            }
        },
        onError: (err: Error) => {
            setStatusToSet(null)
            setFormError(err.message)
            toast.error(err.message || 'Failed to update credit/refund')
        },
    })

    const archiveMutation = useMutation({
        mutationFn: (id: string) => CreditsRefundsService.archiveCreditRefund(id, shopId),
        onSuccess: () => {
            invalidate()
            toast.success('Credit/refund archived')
            onClose()
        },
        onError: (err: Error) => {
            setConfirmArchive(false)
            toast.error(err.message || 'Failed to archive credit/refund')
        },
    })

    useEffect(() => {
        if (!isOpen) {
            setStatusToSet(null)
            setIsEditing(false)
            setConfirmArchive(false)
            setForm(null)
            setFormError('')
        }
    }, [isOpen])

    if (!creditRefund || !displayCreditRefund) return null

    const isPending = displayCreditRefund.status === 'pending'
    const isBusy = updateMutation.isPending || archiveMutation.isPending

    const validNextStatuses = getValidNextStatuses(
        displayCreditRefund.status as 'pending' | 'processed' | 'reconciled'
    )

    const handleStatusChange = (newStatus: CreditRefundStatus) => {
        if (
            isValidStatusTransition(
                displayCreditRefund.status as 'pending' | 'processed' | 'reconciled',
                newStatus as 'pending' | 'processed' | 'reconciled'
            )
        ) {
            setStatusToSet(newStatus)
            updateMutation.mutate({
                id: displayCreditRefund.id,
                data: { status: newStatus },
            })
        }
    }

    const startEditing = () => {
        setForm(toEditForm(displayCreditRefund))
        setFormError('')
        setConfirmArchive(false)
        setIsEditing(true)
    }

    const cancelEditing = () => {
        setIsEditing(false)
        setForm(null)
        setFormError('')
    }

    const setField = (field: keyof EditForm) => (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => setForm((f) => (f ? { ...f, [field]: e.target.value } : f))

    const handleSave = () => {
        if (!form) return
        setFormError('')

        const amountNum = parseFloat(form.amount)
        if (!form.amount || isNaN(amountNum) || amountNum <= 0) {
            setFormError('Please enter a valid amount greater than 0.')
            return
        }
        if (!form.refund_date) {
            setFormError('Please select a date.')
            return
        }
        if (!form.reason.trim()) {
            setFormError('Reason is required.')
            return
        }
        if (!form.description.trim()) {
            setFormError('Description is required.')
            return
        }

        // Only send fields that actually changed, so the history log is precise
        const original = toEditForm(displayCreditRefund)
        const changes: UpdateCreditRefundRequest = {}
        if (Math.abs(amountNum - Number(displayCreditRefund.amount)) >= 0.005) {
            changes.amount = Math.round(amountNum * 100) / 100
        }
        if (form.refund_date !== original.refund_date) changes.refund_date = form.refund_date
        if (form.reason.trim() !== original.reason) changes.reason = form.reason.trim()
        if (form.description.trim() !== original.description) {
            changes.description = form.description.trim()
        }
        if (form.part_number.trim() !== original.part_number) {
            changes.part_number = form.part_number.trim() || null
        }
        if (form.invoice_number.trim() !== original.invoice_number) {
            changes.invoice_number = form.invoice_number.trim() || null
        }
        if (form.notes.trim() !== original.notes) changes.notes = form.notes.trim() || null

        if (Object.keys(changes).length === 0) {
            cancelEditing()
            return
        }

        updateMutation.mutate({ id: displayCreditRefund.id, data: changes })
    }

    const getStatusBadge = (status: string) => {
        const variants: Record<string, string> = {
            pending: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400',
            processed: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
            reconciled: 'bg-green-500/10 text-green-600 dark:text-green-400',
        }
        return (
            <Badge className={variants[status] || ''}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
            </Badge>
        )
    }

    const inputClass = 'bg-white dark:bg-background border-border text-foreground mt-1'

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && !isBusy && onClose()}>
            <DialogContent className="max-w-lg max-h-[90vh] flex flex-col overflow-hidden bg-slate-50 dark:bg-card border-border text-foreground">
                <DialogHeader className="shrink-0">
                    <DialogTitle className="flex items-center gap-2">
                        {isEditing ? 'Edit Credit/Refund' : 'Credit/Refund Details'}
                        {getStatusBadge(displayCreditRefund.status)}
                    </DialogTitle>
                </DialogHeader>

                {isEditing && form ? (
                    <>
                        <div className="space-y-4 overflow-y-auto min-h-0 flex-1 pr-2">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <Label htmlFor="edit-cr-amount" className="text-foreground">Amount *</Label>
                                    <Input
                                        id="edit-cr-amount"
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        value={form.amount}
                                        onChange={setField('amount')}
                                        className={inputClass}
                                        autoFocus
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="edit-cr-date" className="text-foreground">Date *</Label>
                                    <Input
                                        id="edit-cr-date"
                                        type="date"
                                        value={form.refund_date}
                                        onChange={setField('refund_date')}
                                        className={inputClass}
                                    />
                                </div>
                            </div>
                            <div>
                                <Label htmlFor="edit-cr-reason" className="text-foreground">Reason *</Label>
                                <Input
                                    id="edit-cr-reason"
                                    value={form.reason}
                                    onChange={setField('reason')}
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <Label htmlFor="edit-cr-description" className="text-foreground">Description *</Label>
                                <Input
                                    id="edit-cr-description"
                                    value={form.description}
                                    onChange={setField('description')}
                                    className={inputClass}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <Label htmlFor="edit-cr-part" className="text-foreground">Part #</Label>
                                    <Input
                                        id="edit-cr-part"
                                        value={form.part_number}
                                        onChange={setField('part_number')}
                                        className={inputClass}
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="edit-cr-invoice" className="text-foreground">Invoice #</Label>
                                    <Input
                                        id="edit-cr-invoice"
                                        value={form.invoice_number}
                                        onChange={setField('invoice_number')}
                                        className={inputClass}
                                    />
                                </div>
                            </div>
                            <div>
                                <Label htmlFor="edit-cr-notes" className="text-foreground">Notes</Label>
                                <Textarea
                                    id="edit-cr-notes"
                                    value={form.notes}
                                    onChange={setField('notes')}
                                    rows={3}
                                    className={inputClass}
                                />
                            </div>
                            {formError && (
                                <p className="text-sm text-red-600 dark:text-red-400">{formError}</p>
                            )}
                        </div>
                        <div className="shrink-0 flex justify-end gap-2 pt-2">
                            <Button variant="outline" onClick={cancelEditing} disabled={isBusy}>
                                Cancel
                            </Button>
                            <Button
                                onClick={handleSave}
                                disabled={isBusy}
                                className="bg-green-600 hover:bg-green-700"
                            >
                                {updateMutation.isPending ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin mr-1" />
                                        Saving...
                                    </>
                                ) : (
                                    'Save Changes'
                                )}
                            </Button>
                        </div>
                    </>
                ) : (
                    <div className="space-y-4 overflow-y-auto min-h-0 flex-1 pr-2">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label className="text-muted-foreground text-xs flex items-center gap-1">
                                    <DollarSign className="h-3 w-3" />
                                    Amount
                                </Label>
                                <p className="text-xl font-bold text-green-600 dark:text-green-400 mt-1">
                                    {formatCurrency(displayCreditRefund.amount)}
                                </p>
                            </div>
                            <div>
                                <Label className="text-muted-foreground text-xs flex items-center gap-1">
                                    <Calendar className="h-3 w-3" />
                                    Date
                                </Label>
                                <p className="text-foreground mt-1">
                                    {formatDate(displayCreditRefund.refund_date)}
                                </p>
                            </div>
                        </div>

                        <div>
                            <Label className="text-muted-foreground text-xs flex items-center gap-1">
                                <Building2 className="h-3 w-3" />
                                Supplier
                            </Label>
                            <p className="text-foreground mt-1">
                                {displayCreditRefund.supplier || '-'}
                            </p>
                        </div>

                        <div>
                            <Label className="text-muted-foreground text-xs flex items-center gap-1">
                                <FileText className="h-3 w-3" />
                                Reason
                            </Label>
                            <p className="text-foreground mt-1">{displayCreditRefund.reason}</p>
                        </div>

                        {(displayCreditRefund.description || displayCreditRefund.part_number || displayCreditRefund.invoice_number || displayCreditRefund.parts_description) && (
                            <div>
                                <Label className="text-muted-foreground text-xs flex items-center gap-1">
                                    <FileText className="h-3 w-3" />
                                    Parts / description
                                </Label>
                                {displayCreditRefund.description && (
                                    <p className="text-foreground mt-1">{displayCreditRefund.description}</p>
                                )}
                                {displayCreditRefund.part_number && (
                                    <p className="text-sm text-muted-foreground mt-0.5">
                                        Part #: {displayCreditRefund.part_number}
                                    </p>
                                )}
                                {displayCreditRefund.invoice_number && (
                                    <p className="text-sm text-muted-foreground mt-0.5">
                                        Invoice #: {displayCreditRefund.invoice_number}
                                    </p>
                                )}
                                {displayCreditRefund.parts_description && (
                                    <p className="text-sm text-muted-foreground mt-0.5">
                                        {displayCreditRefund.parts_description}
                                    </p>
                                )}
                            </div>
                        )}

                        {displayCreditRefund.notes && (
                            <div>
                                <Label className="text-muted-foreground text-xs flex items-center gap-1">
                                    <StickyNote className="h-3 w-3" />
                                    Notes
                                </Label>
                                <p className="text-foreground mt-1 text-sm">
                                    {displayCreditRefund.notes}
                                </p>
                            </div>
                        )}

                        <Separator />

                        {/* Edit / archive (pending only) */}
                        {isPending ? (
                            confirmArchive ? (
                                <div className="rounded-md border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/5 p-3 space-y-2">
                                    <p className="text-sm text-foreground">
                                        Archive this entry? It will be hidden from the list and totals. The record and its history are kept.
                                    </p>
                                    <div className="flex gap-2 justify-end">
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => setConfirmArchive(false)}
                                            disabled={isBusy}
                                        >
                                            Cancel
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="destructive"
                                            onClick={() => archiveMutation.mutate(displayCreditRefund.id)}
                                            disabled={isBusy}
                                        >
                                            {archiveMutation.isPending ? (
                                                <Loader2 className="h-4 w-4 animate-spin mr-1" />
                                            ) : (
                                                <Archive className="h-4 w-4 mr-1" />
                                            )}
                                            Archive
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex gap-2">
                                    <Button size="sm" variant="outline" onClick={startEditing} disabled={isBusy}>
                                        <Pencil className="h-4 w-4 mr-1" />
                                        Edit
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => setConfirmArchive(true)}
                                        disabled={isBusy}
                                        className="text-red-600 dark:text-red-400"
                                    >
                                        <Archive className="h-4 w-4 mr-1" />
                                        Archive
                                    </Button>
                                </div>
                            )
                        ) : (
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                                <Lock className="h-3 w-3" />
                                Locked: entries can only be edited or archived while Pending.
                            </p>
                        )}

                        {/* Status transition buttons */}
                        {validNextStatuses.length > 0 && (
                            <div>
                                <Label className="text-muted-foreground text-xs mb-2 block">
                                    Update Status
                                </Label>
                                <div className="flex gap-2">
                                    {validNextStatuses.map((s) => (
                                        <Button
                                            key={s}
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                                handleStatusChange(
                                                    s as CreditRefundStatus
                                                )
                                            }
                                            disabled={isBusy}
                                        >
                                            {updateMutation.isPending &&
                                            statusToSet === s ? (
                                                <Loader2 className="h-4 w-4 animate-spin mr-1" />
                                            ) : s === 'processed' ? (
                                                <CheckCircle2 className="h-4 w-4 mr-1" />
                                            ) : (
                                                <FileCheck className="h-4 w-4 mr-1" />
                                            )}
                                            Mark as{' '}
                                            {s.charAt(0).toUpperCase() + s.slice(1)}
                                        </Button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Audit history */}
                        {history.length > 0 && (
                            <>
                                <Separator />
                                <div>
                                    <Label className="text-muted-foreground text-xs flex items-center gap-1 mb-2">
                                        <History className="h-3 w-3" />
                                        History
                                    </Label>
                                    <div className="space-y-2 max-h-40 overflow-y-auto">
                                        {history.map((entry) => {
                                            const changes = entry.action === 'updated' || entry.action === 'status_changed'
                                                ? describeHistoryChanges(entry)
                                                : []
                                            return (
                                                <div
                                                    key={entry.id}
                                                    className="text-xs p-2 rounded bg-muted/50"
                                                >
                                                    <span className="font-medium">
                                                        {entry.action.replace('_', ' ')}
                                                    </span>
                                                    <span className="text-muted-foreground ml-1">
                                                        {formatDate(entry.changed_at)}
                                                    </span>
                                                    {changes.map((c) => (
                                                        <div key={c} className="text-muted-foreground mt-0.5">
                                                            {c}
                                                        </div>
                                                    ))}
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    )
}
