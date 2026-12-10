import type { PlanId } from './plans.js';
import type { SubscriptionStatus } from './lifecycle.js';

export interface SubscriptionRow {
  id: string;
  customerId: string;
  plan: PlanId;
  paymentMethodId: string;
  status: SubscriptionStatus;
}

export interface InvoiceRow {
  id: string;
  subscriptionId: string;
  amount: number;
  currency: string;
  status: 'paid' | 'failed' | 'pending';
}

export class Store {
  readonly subscriptions = new Map<string, SubscriptionRow>();
  private readonly invoices: InvoiceRow[] = [];

  saveSubscription(row: SubscriptionRow): void {
    this.subscriptions.set(row.id, { ...row });
  }

  addInvoice(row: InvoiceRow): void {
    this.invoices.push({ ...row });
  }

  invoicesFor(subscriptionId: string): InvoiceRow[] {
    return this.invoices
      .filter((inv) => inv.subscriptionId === subscriptionId)
      .map((inv) => ({ ...inv }));
  }
}