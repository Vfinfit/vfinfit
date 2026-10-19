/**
 * ==============================================================================
 * vFINFIT Payment Gateway Integration Architecture
 * Flow: App Request ──► Render/Frontend ──► Server API ──► Cashfree Provider API
 * ==============================================================================
 *
 * Handover Package Directory:
 *   file:///c:/Users/variz/Desktop/INTERSHIP/finfit/app-payment-gateway/
 *
 * 1. App Request:
 *    - Mobile App (Kotlin Multiplatform / Android / iOS) initiates checkout
 *    - Calls POST https://www.vfinfit.com/api/cashfree/simple-order
 *
 * 2. Server API:
 *    - Server validates customer session (requireClientAuth)
 *    - Creates an attempt record in billing_payment_attempts (status: 'CREATED')
 *    - Sanitizes 10-digit phone and customer metadata
 *
 * 3. Cashfree Call API:
 *    - Dispatches to Cashfree Production API (https://api.cashfree.com/pg/orders)
 *    - Receives { cf_order_id, payment_session_id, order_status: 'ACTIVE' }
 *    - Returns { paymentSessionId, orderId, mode: 'production' } to the app
 *
 * 4. App SDK Launch:
 *    - Android: CFPaymentGatewayService.getInstance().doPayment(activity, dropInPayment)
 *    - iOS: CFPaymentGatewayService.getInstance().doPayment(dropIn, rootViewController)
 *
 * 5. Settlement & Verification:
 *    - App receives onPaymentVerify(orderId) callback
 *    - Calls GET https://www.vfinfit.com/api/cashfree/order-status?order_id=...
 *    - Backend reconciles database attempt and generates official receipt
 *    - Server webhook fallback (POST /api/cashfree/webhook) handles dropped connections
 */

export interface CashfreeSimpleOrderRequest {
  invoiceId: string;
  amount: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
}

export interface CashfreeSimpleOrderResponse {
  paymentSessionId: string;
  orderId: string;
  mode: 'production' | 'sandbox';
}

export interface CashfreeOrderStatusResponse {
  orderId: string;
  status: 'PAID' | 'PENDING' | 'FAILED';
  paid: boolean;
}
