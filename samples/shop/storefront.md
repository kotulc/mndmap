---
title: Storefront
type: service
status: done
---

Shows the catalogue and turns a cart into an order.

Asks [payments](payments.md "pay") for the money, then writes the order to [orders](orders.md "placed").

## Owns

The catalogue and the open carts.

## When it fails

Carts are kept for a day, so customers can pick up where they left off.
