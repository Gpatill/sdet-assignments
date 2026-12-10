import express from 'express';
import { isPlanId, PLANS } from './plans.js';
import type { PaymentProvider } from './payment.js';
import { Store } from './store.js';

export function createApp(store: Store, provider: PaymentProvider) {
  const app = express();
  app.use(express.json());

  let subSeq = 1;
  let invSeq = 1;

  app.post('/subscriptions', async (req, res) => {
    const { customer_id, plan, payment_method_id } = req.body ?? {};
    if (!customer_id || !payment_method_id || !isPlanId(plan)) {
      res.status(400).json({ error: 'invalid subscription request' });
      return;
    }

    const cfg = PLANS[plan];
    const id = `sub_${String(subSeq++).padStart(3, '0')}`;

    if (cfg.trialDays > 0) {
      store.saveSubscription({
        id,
        customerId: customer_id,
        plan,
        paymentMethodId: payment_method_id,
        status: 'trialing',
      });
      res.status(201).json({ id, customer_id, plan, status: 'trialing' });
      return;
    }

    const outcome = await provider.charge({
      customerId: customer_id,
      paymentMethodId: payment_method_id,
      amount: cfg.amount,
      currency: cfg.currency,
      reference: id,
    });

    if (outcome.kind !== 'succeeded') {
      const invId = `inv_${String(invSeq++).padStart(3, '0')}`;
      store.addInvoice({
        id: invId,
        subscriptionId: id,
        amount: cfg.amount,
        currency: cfg.currency,
        status: outcome.kind === 'declined' ? 'failed' : 'pending',
      });
      store.saveSubscription({
        id,
        customerId: customer_id,
        plan,
        paymentMethodId: payment_method_id,
        status: 'past_due',
      });
      res.status(201).json({ id, customer_id, plan, status: 'past_due' });
      return;
    }

    const invId = `inv_${String(invSeq++).padStart(3, '0')}`;
    store.addInvoice({
      id: invId,
      subscriptionId: id,
      amount: cfg.amount,
      currency: cfg.currency,
      status: 'paid',
    });
    store.saveSubscription({
      id,
      customerId: customer_id,
      plan,
      paymentMethodId: payment_method_id,
      status: 'active',
    });
    res.status(201).json({ id, customer_id, plan, status: 'active' });
  });

  return app;
}