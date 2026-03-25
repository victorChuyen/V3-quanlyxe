# Billing & Plans (placeholder)

This is a placeholder describing billing integration points for FleetPro V3.

Recommended flow

1. Use a SaaS billing provider (Stripe/PayPal) to manage subscriptions and invoices.
2. Map subscriptions to tenant accounts; store subscription id in a `tenants` sheet or external DB.
3. Enforce feature access in the frontend by checking subscription status via backend.

Notes

- Google Apps Script + Sheets is not suitable for complex billing logic. Use a server-side component (Cloud Functions / Node) to securely handle webhooks and billing-sensitive operations.
