import "server-only";

/*
 * Where payment gateways and shipping companies plug in later.
 *
 * Today the store takes cash on delivery and the owner types the courier and tracking
 * number on the order page. Orders already carry what a connection needs:
 *   orders.paymentMethod  "COD" now; a gateway's id later (e.g. "paymob", "fawry")
 *   orders.paymentStatus  UNPAID → PAID / FAILED / REFUNDED (cash orders turn PAID on delivery)
 *   orders.paymentRef     the gateway's payment id
 *   orders.courier, orders.trackingNumber
 *
 * To add a gateway: implement PaymentProvider, add it to PAYMENT_PROVIDERS, show it at
 * checkout, and add a webhook route (app/api/payments/[provider]/route.ts) that calls
 * verifyWebhook and then sets paymentStatus. The amount always comes from the order row
 * (computed on the server), never from the browser.
 * To add a courier: implement ShippingProvider and call createShipment when an order is
 * marked Confirmed; save the tracking number it returns on the order.
 * Keys go in server-only environment variables (never NEXT_PUBLIC_*).
 */

export type OrderForIntegration = {
  id: string;
  number: string;
  total: number; // piasters
  name: string;
  phone: string;
  email: string | null;
  governorate: string;
  city: string;
  address: string;
};

export interface PaymentProvider {
  id: string;
  label: string;
  /** Starts a payment and returns where to send the shopper. */
  start(order: OrderForIntegration, returnUrl: string): Promise<{ redirectUrl: string; ref: string }>;
  /** Checks a webhook really came from the gateway; returns the payment result. */
  verifyWebhook(req: Request): Promise<{ orderNumber: string; ref: string; status: "PAID" | "FAILED" | "REFUNDED" } | null>;
}

export interface ShippingProvider {
  id: string;
  label: string;
  createShipment(order: OrderForIntegration, cashToCollect: number): Promise<{ trackingNumber: string; labelUrl?: string }>;
  trackingUrl(trackingNumber: string): string;
}

/** Payment methods offered at checkout. Cash on delivery needs no provider. */
export const PAYMENT_PROVIDERS: PaymentProvider[] = [];
export const SHIPPING_PROVIDERS: ShippingProvider[] = [];
