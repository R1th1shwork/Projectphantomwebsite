# Vector

Vector's Bun server serves the site pages and handles experience bookings, payment status, and passes.

## Tour booking and pass flow

1. A visitor opens an experience, chooses an available tour assistant, and submits their name, email, date, and group size.
2. The visitor chooses a preferred payment method: online or directly to the tour assistant.
3. The pass page shows the visitor's name, experience, assistant name, preferred payment method, booking reference, and QR code. No money is collected while `VECTOR_ACCEPT_PAYMENTS` is unset or `0`.

**Trial mode — payments are currently disabled. No money is collected online or directly through Vector.** The illustrative hosted experience fee is AED 100 per person. The payment choice is for illustration: the site does not collect payment while payments are disabled. Stripe Checkout and direct-payment handlers remain in the project but are disabled by default. They can only be enabled deliberately with `VECTOR_ACCEPT_PAYMENTS=1`, alongside the required payment provider configuration.

Vector is intended to operate as a nonprofit/NGO service. It takes no platform fee or commission, including from 2027 onward; the guide or seller keeps the full amount. This model is a stated project policy, not yet validated through live transactions.

## Operating budget

The team reports free hosting and domain, automated monitoring and volunteer support. Expected cash costs are AED 0 while those arrangements hold. Vector aims to secure AED 1,000 annually through approved sponsorships or grants for maintenance and community support as needed. Funding is unconfirmed and would be fully reinvested. Check applicable UAE permissions before fundraising.

## Enable live bookings and online payment

Set these as server environment variables. Never add secret values to this repository or expose them in browser code.

```sh
VECTOR_LIVE=1
VECTOR_DASHBOARD_KEY=<long private dashboard password>
VECTOR_NOTIFY_WEBHOOK=<https endpoint for booking and payment notifications>
VECTOR_PUBLIC_URL=https://<your-domain>
VECTOR_ACCEPT_PAYMENTS=0
STRIPE_SECRET_KEY=<Stripe platform secret key>
STRIPE_WEBHOOK_SECRET=<signing secret for the webhook below>
VECTOR_STRIPE_ACCOUNT_G1=<connected account id for assistant g1>
VECTOR_STRIPE_ACCOUNT_G2=<connected account id for assistant g2>
VECTOR_STRIPE_ACCOUNT_G3=<connected account id for assistant g3>
```

Stripe checkout and direct payment remain off with `VECTOR_ACCEPT_PAYMENTS=0`. If you later decide to accept payments, switch this setting to `1`, create a Stripe webhook endpoint at `https://<your-domain>/stripe/webhook`, subscribe to `checkout.session.completed` and `checkout.session.async_payment_succeeded`, and configure a connected account for each assistant.

Bookings and payment confirmations remain disabled unless the existing live configuration (`VECTOR_LIVE`, dashboard key, and notification webhook) is complete. Replace sample tour assistants, descriptions, and availability with confirmed details before accepting real bookings.

Run locally with `bun install` and `bun run start` from this directory. A `file://` preview cannot process bookings or payments; use the Bun server or deploy the server to a host that supports Bun and persistent storage.

For the nonprofit funding model, see [Vector economics](../docs/ECONOMICS.md).
