---
title: Orders
type: service
status: active
---

Keeps every order and tells the rest of the shop when one is placed.

Tells [shipping](shipping.md "ship") what to send.

## Owns

The orders, and what state each is in.

## When it fails

Placed orders wait in its outbox and go out when it is back.
