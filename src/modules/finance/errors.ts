// Coded finance errors — every failure mode has a stable machine code the API
// layer maps to HTTP statuses (same contract as the rest of SiteForge).

export class FinanceError extends Error {
  constructor(
    public code: string,
    public detail?: string
  ) {
    super(code);
  }
}

// Convenience builders — keep call sites terse and codes greppable.
export const finErr = {
  notFound: (what: string) => new FinanceError(`FIN_${what}_NOT_FOUND`),
  forbidden: () => new FinanceError("FIN_FORBIDDEN"),
  invalid: (what: string) => new FinanceError(`FIN_${what}_INVALID`),
  conflict: (what: string) => new FinanceError(`FIN_${what}_CONFLICT`),
  notConfigured: () => new FinanceError("FIN_PROVIDER_NOT_CONFIGURED"),
  providerUnknown: (key: string) => new FinanceError("FIN_PROVIDER_UNKNOWN", key),
  providerDisabled: (key: string) => new FinanceError("FIN_PROVIDER_DISABLED", key),
  providerFailed: (detail?: string) => new FinanceError("FIN_PROVIDER_FAILED", detail),
  unsupportedCurrency: (c: string) => new FinanceError("FIN_CURRENCY_UNSUPPORTED", c),
  insufficientFunds: () => new FinanceError("FIN_WALLET_INSUFFICIENT_FUNDS"),
  amountMismatch: (detail?: string) => new FinanceError("FIN_AMOUNT_MISMATCH", detail),
  alreadySettled: () => new FinanceError("FIN_PAYMENT_ALREADY_SETTLED"),
  orderNotPayable: () => new FinanceError("FIN_ORDER_NOT_PAYABLE"),
  invoiceImmutable: () => new FinanceError("FIN_INVOICE_IMMUTABLE"),
  refundExceedsPaid: () => new FinanceError("FIN_REFUND_EXCEEDS_PAID"),
  webhookInvalid: () => new FinanceError("FIN_WEBHOOK_INVALID_SIGNATURE"),
  webhookUnhandled: (type: string) => new FinanceError("FIN_WEBHOOK_UNHANDLED", type),
  testAdapterRefused: () => new FinanceError("FIN_TEST_ADAPTER_REFUSED"),
};
