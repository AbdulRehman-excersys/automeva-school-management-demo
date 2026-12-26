/** Splits an amount into equal whole parts; any remainder goes on the first. */
export function splitAmounts(total: number, parts: number): number[] {
  const each = Math.floor(total / parts)
  return Array.from({ length: parts }, (_, i) => (i === 0 ? total - each * (parts - 1) : each))
}

/** A made-up reference for the demo voucher. It is not a real consumer number. */
export const voucherRef = (invoiceNumber: string) => `DEMO-0000-${invoiceNumber.replace(/\D/g, '').padStart(6, '0')}`
