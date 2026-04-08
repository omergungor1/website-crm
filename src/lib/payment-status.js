/** projects.payment_status: pending | paid */
export function paymentStatusLabelTr(status) {
  if (status === 'paid') return 'Ödenmiş';
  return 'Bekliyor';
}
