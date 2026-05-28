# Security Specification: Multi-Vendor Food Subscription PWA

## 1. Data Invariants

1. **User Role Lock**: Users are strictly prevented from altering or assigning their own `role` or `commissionRate` fields once established, preventing standard privilege escalation.
2. **Subscription Ownership**: A client can only query or read subscriptions where `customerId == request.auth.uid`. A vendor can only read subscriptions where `vendorId == request.auth.uid`.
3. **Delivery Cohesion**: A delivery document cannot be scheduled or updated unless it corresponds to an active, valid subscription with identical customer, vendor, and item definitions.
4. **Temporal Authenticity**: Crucial fields such as `createdAt` and `updatedAt` must match the server-generated `request.time` exactly.
5. **Vendor Catalog Isolation**: Vendors can only write, update, or delete menu items where they are the verified parent (`vendorId == request.auth.uid`).
6. **Financial Integrity**: A customer cannot self-complete or override vendor payout parameters. Balance updates for vendors during payment simulations must strictly check correctness.

---

## 2. The "Dirty Dozen" Payloads (Attack Vectors)

These payloads are designed to challenge our Zero-Trust Fortress model.

### 1. Self-Promote User to Admin (Privilege Escalation)
Subject: Submitting a profile update to change the `role` to `admin`.
```json
// Path: /users/attackerUID
{
  "uid": "attackerUID",
  "email": "attacker@spam.com",
  "name": "Attacker",
  "role": "admin"
}
```
*Expected Result:* `PERMISSION_DENIED` - Users cannot modify their role.

### 2. Bypass Commission (Spoofing Commission Rate)
Subject: Registering as a restaurant vendor with a self-assigned `commissionRate` of `0` instead of standard `0.10`.
```json
// Path: /users/vendorUID
{
  "uid": "vendorUID",
  "email": "vendor@delicious.com",
  "name": "Greedy Cafe",
  "role": "vendor",
  "commissionRate": 0.0
}
```
*Expected Result:* `PERMISSION_DENIED` - The system validation helper ensures `commissionRate` is regulated by admin or fixed on profile instantiation.

### 3. Hijack Menu Items (Vendor Spoofing)
Subject: An authenticated vendor attempting to edit or delete another restaurant's menu item.
```json
// Path: /menu_items/item_abc
// Attacker authenticated as maliciousVendorUID
{
  "id": "item_abc",
  "vendorId": "anotherVendorUID",
  "name": "Steal Dish",
  "price": 10
}
```
*Expected Result:* `PERMISSION_DENIED` - Vendor ID must match the request's authenticated UID.

### 4. Overpricing Manipulation (Zero or Negative Prices)
Subject: Creating a food catalog item with a negative price.
```json
// Path: /menu_items/malicious_dish
{
  "id": "malicious_dish",
  "vendorId": "vendorUID",
  "name": "Free Lunch",
  "price": -100,
  "category": "Lunch"
}
```
*Expected Result:* `PERMISSION_DENIED` - Numeric checks on schemas enforce price > 0.

### 5. Foreign Subscription Peek (PII Data Scraping)
Subject: A customer attempting to read subscription documents owned by another subscriber.
```json
// Path: /subscriptions/stolenSubId
// Attacker authenticated as customerUID_B
// Attempting to read a document with customerId = customerUID_A
```
*Expected Result:* `PERMISSION_DENIED` - Readers must be the customer or corresponding vendor.

### 6. Free Subscription Injection (Unpaid Activation)
Subject: Customer trying to create a subscription directly with `status: "active"` without integrating/supplying a Paystack transaction reference.
```json
// Path: /subscriptions/unpaidSubId
{
  "id": "unpaidSubId",
  "customerId": "attackerUID",
  "vendorId": "vendorUID",
  "menuItemId": "dish_1",
  "planDuration": "30_days",
  "totalPaid": 0,
  "status": "active"
}
```
*Expected Result:* `PERMISSION_DENIED` - Payment validation checks require specific formats and positive transaction balances.

### 7. Post-Terminal State Tampering (Reopening Ended Subscription)
Subject: Modifying a completed/expired subscription back to an "active" status.
```json
// Path: /subscriptions/pastSubId
// Changing status from "completed" to "active"
```
*Expected Result:* `PERMISSION_DENIED` - State lock prevent updates once reached terminal state.

### 8. Denial of Wallet via Giant Resource Injection
Subject: Injecting a 2MB string inside the JSON parameters or ID paths.
```json
// Path: /users/junkID_with_1000_characters_long
```
*Expected Result:* `PERMISSION_DENIED` - Enforced `isValidId` and `.size()` limits.

### 9. Scheduling Meals Outside Subscription
Subject: Subscribing customer scheduling a daily meal delivery for a vendor we didn't buy from.
```json
// Path: /deliveries/delivery123
{
  "id": "delivery123",
  "subscriptionId": "myActiveSub",
  "customerId": "attackerUID",
  "vendorId": "someoneElseVendorUID", // Stolen reference
  "date": "2026-06-01",
  "status": "scheduled"
}
```
*Expected Result:* `PERMISSION_DENIED` - Cross-document reference validation forces alignment.

### 10. Self-Claiming Deliveries (Falsifying Handover)
Subject: Customer claiming they received a meal by updating delivery status to `claimed` or `delivered` directly, bypassing the vendor's QR verification workflow.
```json
// Path: /deliveries/delivery123
// Attacker changes status from 'scheduled' to 'claimed' or 'delivered' directly
```
*Expected Result:* `PERMISSION_DENIED` - Status handshakes can only be scanned/verified by the authenticated vendor.

### 11. Spoofing Server Timestamp (Manipulating Historic Timelines)
Subject: Submitting a created-at timestamp in the past to look older.
```json
// Path: /menu_items/retro_item
{
  "id": "retro_item",
  "vendorId": "vendorUID",
  "createdAt": "2000-01-01T00:00:00Z"
}
```
*Expected Result:* `PERMISSION_DENIED` - `createdAt` must strictly match `request.time`.

### 12. Unverified Email Access
Subject: Authenticated user attempting to register or write data before verifying their email address.
*Expected Result:* `PERMISSION_DENIED` - Rule checks mandate `email_verified == true`.

---

## 3. Test Runner Specification (`firestore.rules.test.ts`)

While standard environments compile testing modules natively, our production specification outlines direct mapping for these assertions checking `PERMISSION_DENIED` across all collections. All client actions are filtered:

```typescript
// Test assertions for dirty dozen payloads
describe("Firestore Fortress Security Rules", () => {
  it("forces role integrity on user creation and update", async () => {
    // Assert user cannot create/update profile with self-assigned 'admin' role
  });
  it("blocks duplicate menu writes off authenticating UIDs", async () => {
    // Assert malicious vendor cannot modify other menu items
  });
  it("prevents arbitrary listing and query scraping of subscriptions", async () => {
    // Assert customer cannot read another customer's subscription logs
  });
  it("closes status transitions once sub becomes inactive or finished", async () => {
    // Assert terminal state rules block state reverting
  });
});
```
