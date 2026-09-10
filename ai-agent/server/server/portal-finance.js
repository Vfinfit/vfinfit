const cents = value => {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n) || n < 0) throw new Error('Invalid financial amount in a saved transaction.');
  return Math.round((n + Number.EPSILON) * 100);
};
function paymentSummary(payments) {
  let gross = 0, refunds = 0, pending = 0, tax = 0;
  const currencies = new Set(payments.map(p => p.currency || 'INR'));
  if ([...currencies].some(c => c !== 'INR')) throw new Error('Multiple currencies cannot be combined in the INR report.');
  for (const p of payments) {
    const amount = cents(p.totalAmount), refund = cents(p.refundAmount);
    if (refund > amount) throw new Error('A refund exceeds its original transaction.');
    if (['COMPLETED','REFUNDED','PARTIALLY_REFUNDED'].includes(p.status)) {
      gross += amount; refunds += refund;
      tax += amount ? Math.round(cents(p.taxAmount) * (amount - refund) / amount) : 0;
    } else if (['PENDING','PROCESSING'].includes(p.status)) pending += amount;
  }
  return { currency: 'INR', gross: gross / 100, refunds: refunds / 100, net: (gross-refunds)/100, pending: pending/100, netTax: tax/100 };
}
module.exports = { paymentSummary, cents };
