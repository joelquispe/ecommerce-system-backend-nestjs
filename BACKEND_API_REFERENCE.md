# E-Commerce Backend API Reference

> **Purpose**: Complete reference for the NestJS backend API — entities, endpoints, DTOs, enums, and relationships — to guide frontend implementation.

---

## Table of Contents

1. [API Response Format](#api-response-format)
2. [Authentication](#authentication)
3. [Entity Relationship Diagram](#entity-relationship-diagram)
4. [Modules](#modules)
   - [Auth](#1-auth)
   - [Users](#2-users)
   - [Roles](#3-roles)
   - [Categories](#4-categories)
   - [Products](#5-products)
   - [Product Variants](#6-product-variants)
   - [Product Images](#7-product-images)
   - [Attributes](#8-attributes)
   - [Carts](#9-carts)
   - [Orders](#10-orders)
   - [Payments](#11-payments)
   - [Coupons](#12-coupons)
   - [Addresses](#13-addresses)
   - [Subscription Plans](#14-subscription-plans)
   - [Subscriptions](#15-subscriptions)
5. [Enums Reference](#enums-reference)
6. [TypeScript Interfaces for Frontend](#typescript-interfaces-for-frontend)

---

## API Response Format

All endpoints return a standardized wrapper:

```ts
interface ApiResponse<T> {
  data: T | null;
  message: string | null;
  path: string;
  statusCode: number;
}
```

**Example:**
```json
{
  "data": { "id": 1, "name": "Electronics" },
  "message": "Operation successful",
  "path": "/categories/1",
  "statusCode": 200
}
```

---

## Authentication

- **Method**: JWT Bearer Token
- **Header**: `Authorization: Bearer <token>`
- **Public endpoints** are marked with `@Public()` — no token required
- **Admin endpoints** require role `ADMIN`
- Token is returned on login/register

---

## Entity Relationship Diagram

```
┌──────────┐      ┌──────────┐
│  Role     │1───M│  User     │
└──────────┘      └────┬─────┘
                       │1
              ┌────────┼─────────────────────┐
              │M       │M                    │M
        ┌─────────┐  ┌──────────┐    ┌──────────────┐
        │ Address  │  │  Cart    │    │ Subscription │
        └─────────┘  └────┬─────┘    └──────┬───────┘
                          │1                 │M
                          │M                 │1
                    ┌───────────┐    ┌──────────────────┐
                    │ CartItem  │    │ SubscriptionPlan  │
                    └─────┬─────┘   └────────┬──────────┘
                          │M                 │M
                          │1                 │1
                   ┌──────────────┐   ┌──────────┐
                   │ProductVariant│   │ Product  │
                   └──┬───────┬───┘   └──┬───┬───┘
                      │M      │1         │1  │1
                      │1      │M         │M  │M
   ┌────────────────────┐  ┌──────┐  ┌────────────┐  ┌──────────────┐
   │VariantAttributeVal │  │Order │  │ProductImage│  │  Category     │
   └────────┬───────────┘  │Item  │  └────────────┘  │  (self-ref)  │
            │M             └──┬───┘                   └──────────────┘
            │1                │M
   ┌──────────────┐     ┌─────────┐     ┌──────────┐
   │AttributeValue│     │  Order  │────M│ Payment  │
   └──────┬───────┘     └─────────┘     └──────────┘
          │M                │M
          │1                │1
   ┌──────────┐        ┌────────┐
   │Attribute │        │ Coupon │ (referenced by couponId)
   └──────────┘        └────────┘
```

---

## Modules

### 1. Auth

Handles registration, login, and profile retrieval.

#### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/auth/login` | Public | Login with email & password |
| `POST` | `/auth/register` | Public | Register a new user |
| `GET` | `/auth/roles-for-registration` | Public | Get roles available for registration |
| `GET` | `/auth/profile` | JWT | Get current user profile |

#### DTOs

**LoginDto**
```ts
{
  email: string;       // required, valid email
  password: string;    // required, min 8 chars
}
```

**RegisterDto**
```ts
{
  name: string;        // required, max 150
  email: string;       // required, valid email, max 150
  password: string;    // required, min 8, max 255
  phone?: string;      // optional, max 20
  roleId: number;      // required
}
```

**Login Response**
```ts
{
  access_token: string;
}
```

---

### 2. Users

Admin-only user management.

#### Entity: `User`

| Field | Type | Notes |
|-------|------|-------|
| `id` | `number` (bigint) | PK, auto-increment |
| `name` | `string` | max 150 |
| `email` | `string` | max 150, unique |
| `password` | `string` | excluded from responses |
| `phone` | `string \| null` | max 20 |
| `roleId` | `number` | FK → Role |
| `role` | `Role` | eager loaded |
| `createdAt` | `Date` | |
| `updatedAt` | `Date` | |

#### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/users` | Admin | Create user |
| `GET` | `/users` | Admin | List all users |
| `GET` | `/users/:id` | JWT | Get user by ID |
| `PATCH` | `/users/:id` | Admin | Update user |
| `DELETE` | `/users/:id` | Admin | Delete user |

#### DTOs

**CreateUserDto**
```ts
{
  name: string;        // required, max 150
  email: string;       // required, valid email
  password: string;    // required, min 8
  phone?: string;      // optional, max 20
  roleId: number;      // required
}
```

**UpdateUserDto** — all fields optional
```ts
{
  name?: string;
  email?: string;
  password?: string;
  phone?: string;
  roleId?: number;
}
```

---

### 3. Roles

Admin-only role management. Roles are used for RBAC (e.g., `USER`, `ADMIN`).

#### Entity: `Role`

| Field | Type | Notes |
|-------|------|-------|
| `id` | `number` (bigint) | PK |
| `name` | `string` | max 50, unique |
| `description` | `string \| null` | max 255 |
| `createdAt` | `Date` | |
| `updatedAt` | `Date` | |
| `users` | `User[]` | relation |

#### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/roles` | Admin | Create role |
| `GET` | `/roles` | JWT | List all roles |
| `GET` | `/roles/:id` | JWT | Get role by ID |
| `PATCH` | `/roles/:id` | Admin | Update role |
| `DELETE` | `/roles/:id` | Admin | Delete role |

#### DTOs

**CreateRoleDto**
```ts
{
  name: string;           // required, max 50
  description?: string;   // optional, max 255
}
```

**UpdateRoleDto** — PartialType(CreateRoleDto)

---

### 4. Categories

Hierarchical product categories with self-referential parent-child relationships.

#### Entity: `Category`

| Field | Type | Notes |
|-------|------|-------|
| `id` | `number` (bigint) | PK |
| `name` | `string` | max 100 |
| `slug` | `string` | max 120, unique |
| `parentId` | `number \| null` | FK → Category (self) |
| `parent` | `Category \| null` | relation |
| `children` | `Category[]` | relation |
| `createdAt` | `Date` | |

#### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/categories` | Admin | Create category |
| `GET` | `/categories` | Public | List all categories |
| `GET` | `/categories/roots` | Public | List root categories (no parent) |
| `GET` | `/categories/:id` | Public | Get category by ID |
| `PATCH` | `/categories/:id` | Admin | Update category |
| `DELETE` | `/categories/:id` | Admin | Delete category |

#### DTOs

**CreateCategoryDto**
```ts
{
  name: string;           // required, max 100
  slug: string;           // required, max 120, lowercase-hyphen pattern
  parentId?: number | null; // optional
}
```

**UpdateCategoryDto** — PartialType(CreateCategoryDto)

---

### 5. Products

Products support three types: `SIMPLE`, `VARIANT` (with variants), `SUBSCRIPTION` (with plans).

#### Entity: `Product`

| Field | Type | Notes |
|-------|------|-------|
| `id` | `number` (bigint) | PK |
| `categoryId` | `number` | FK → Category |
| `category` | `Category` | relation |
| `name` | `string` | max 200 |
| `description` | `string \| null` | |
| `type` | `ProductType` | SIMPLE / VARIANT / SUBSCRIPTION |
| `isActive` | `boolean` | default true |
| `createdAt` | `Date` | |
| `updatedAt` | `Date` | |
| `variants` | `ProductVariant[]` | relation |
| `images` | `ProductImage[]` | relation |
| `subscriptionPlans` | `SubscriptionPlan[]` | relation |

#### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/products?type=SIMPLE` | Admin | Create simple product |
| `POST` | `/products?type=VARIANT` | Admin | Create product with variants |
| `POST` | `/products?type=SUBSCRIPTION` | Admin | Create product with plans |
| `GET` | `/products` | Public | List products (`?activeOnly=true&categoryId=1`) |
| `GET` | `/products/:id` | Public | Get product by ID (with variants, images, plans) |
| `PATCH` | `/products/:id` | Admin | Update product |
| `DELETE` | `/products/:id` | Admin | Delete product |

#### DTOs

**CreateProductDto** (SIMPLE)
```ts
{
  categoryId: number;
  name: string;              // max 200
  description?: string | null;
  type?: ProductType;        // default SIMPLE
  isActive?: boolean;        // default true
}
```

**CreateProductWithVariantsDto** (VARIANT)
```ts
{
  categoryId: number;
  name: string;
  description?: string | null;
  type?: ProductType;        // default VARIANT
  isActive?: boolean;
  variants: {
    sku: string;             // max 100, unique
    price: number;           // >= 0
    stock?: number;          // default 0
    imageUrl?: string | null;
    attributeValueIds?: number[];
  }[];
}
```

**CreateProductWithPlansDto** (SUBSCRIPTION)
```ts
{
  categoryId: number;
  name: string;
  description?: string | null;
  type?: ProductType;        // SUBSCRIPTION
  isActive?: boolean;
  plans: {
    name: string;            // max 100
    price: number;           // >= 0
    interval: SubscriptionInterval; // MONTHLY | YEARLY
    duration: number;        // >= 1, months
  }[];
}
```

**UpdateProductDto** — PartialType(CreateProductDto)

---

### 6. Product Variants

Variants represent purchasable SKUs of a product (size, color combinations).

#### Entity: `ProductVariant`

| Field | Type | Notes |
|-------|------|-------|
| `id` | `number` (bigint) | PK |
| `productId` | `number` | FK → Product |
| `sku` | `string` | max 100, unique |
| `price` | `number` (decimal) | precision 10,2 |
| `stock` | `number` (int) | default 0 |
| `imageUrl` | `string \| null` | |
| `createdAt` | `Date` | |
| `variantAttributeValues` | `VariantAttributeValue[]` | relation |

#### Entity: `VariantAttributeValue` (pivot)

| Field | Type | Notes |
|-------|------|-------|
| `id` | `number` | PK |
| `productVariantId` | `number` | FK → ProductVariant |
| `attributeValueId` | `number` | FK → AttributeValue |

#### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/products/:productId/variants` | Admin | Create variant |
| `GET` | `/products/:productId/variants` | Public | List variants for product |
| `GET` | `/products/:productId/variants/:variantId` | Public | Get variant by ID |
| `PATCH` | `/products/:productId/variants/:variantId` | Admin | Update variant |
| `DELETE` | `/products/:productId/variants/:variantId` | Admin | Delete variant |

#### DTOs

**CreateProductVariantDto**
```ts
{
  sku: string;               // required, max 100
  price: number;             // required, >= 0
  stock?: number;            // optional, default 0
  imageUrl?: string | null;  // optional, valid URL
  attributeValueIds?: number[]; // optional, link to attribute values
}
```

**UpdateProductVariantDto** — PartialType(CreateProductVariantDto)

---

### 7. Product Images

Multiple images per product, one can be marked as main.

#### Entity: `ProductImage`

| Field | Type | Notes |
|-------|------|-------|
| `id` | `number` (bigint) | PK |
| `productId` | `number` | FK → Product |
| `url` | `string` (text) | |
| `isMain` | `boolean` | default false |

#### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/products/:productId/images` | Admin | Add image |
| `GET` | `/products/:productId/images` | Public | List images |
| `GET` | `/products/:productId/images/:imageId` | Public | Get image |
| `PATCH` | `/products/:productId/images/:imageId` | Admin | Update image |
| `DELETE` | `/products/:productId/images/:imageId` | Admin | Delete image |

#### DTOs

**CreateProductImageDto**
```ts
{
  url: string;          // required, valid URL
  isMain?: boolean;     // default false
}
```

**UpdateProductImageDto** — PartialType(CreateProductImageDto)

---

### 8. Attributes

Product attributes (e.g., Color, Size) and their values (e.g., Red, Blue, M, L).

#### Entity: `Attribute`

| Field | Type | Notes |
|-------|------|-------|
| `id` | `number` (bigint) | PK |
| `name` | `string` | max 100 |
| `values` | `AttributeValue[]` | relation |

#### Entity: `AttributeValue`

| Field | Type | Notes |
|-------|------|-------|
| `id` | `number` (bigint) | PK |
| `attributeId` | `number` | FK → Attribute |
| `value` | `string` | max 100 |

#### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/attributes` | Admin | Create attribute (with optional values) |
| `GET` | `/attributes` | Public | List all attributes with values |
| `GET` | `/attributes/:id` | Public | Get attribute by ID |
| `PATCH` | `/attributes/:id` | Admin | Update attribute |
| `DELETE` | `/attributes/:id` | Admin | Delete attribute |
| `POST` | `/attributes/:id/values` | Admin | Add value to attribute |
| `DELETE` | `/attributes/:id/values/:valueId` | Admin | Remove value from attribute |

#### DTOs

**CreateAttributeDto**
```ts
{
  name: string;           // required, max 100
  values?: string[];      // optional, initial values
}
```

**CreateAttributeValueDto**
```ts
{
  value: string;          // required, max 100
}
```

**UpdateAttributeDto** — PartialType(CreateAttributeDto)

---

### 9. Carts

Per-user shopping cart with items referencing product variants.

#### Entity: `Cart`

| Field | Type | Notes |
|-------|------|-------|
| `id` | `number` (bigint) | PK |
| `userId` | `number` | FK → User, unique (one cart per user) |
| `createdAt` | `Date` | |
| `items` | `CartItem[]` | relation |

#### Entity: `CartItem`

| Field | Type | Notes |
|-------|------|-------|
| `id` | `number` (bigint) | PK |
| `cartId` | `number` | FK → Cart |
| `productVariantId` | `number` | FK → ProductVariant |
| `quantity` | `number` (int) | default 1 |

#### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/carts` | JWT | Get my cart (auto-created if none) |
| `POST` | `/carts/items` | JWT | Add item to cart |
| `PATCH` | `/carts/items/:itemId` | JWT | Update item quantity |
| `DELETE` | `/carts/items/:itemId` | JWT | Remove item from cart |
| `DELETE` | `/carts` | JWT | Clear entire cart |

#### DTOs

**AddCartItemDto**
```ts
{
  productVariantId: number;  // required
  quantity: number;          // required, >= 1
}
```

**UpdateCartItemDto**
```ts
{
  quantity: number;          // required, >= 0 (0 = remove)
}
```

---

### 10. Orders

Orders are created from the cart via checkout. Supports coupon codes.

#### Entity: `Order`

| Field | Type | Notes |
|-------|------|-------|
| `id` | `number` (bigint) | PK |
| `userId` | `number` | FK → User |
| `addressId` | `number` | FK → Address |
| `total` | `number` (decimal) | precision 10,2 |
| `couponId` | `number \| null` | FK → Coupon |
| `status` | `OrderStatus` | PENDING / PAID / SHIPPED / DELIVERED / CANCELLED |
| `createdAt` | `Date` | |
| `items` | `OrderItem[]` | relation |

#### Entity: `OrderItem`

| Field | Type | Notes |
|-------|------|-------|
| `id` | `number` (bigint) | PK |
| `orderId` | `number` | FK → Order |
| `productVariantId` | `number` | FK → ProductVariant |
| `price` | `number` (decimal) | snapshot price at time of purchase |
| `quantity` | `number` (int) | |

#### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/orders/checkout` | JWT | Create order from cart |
| `GET` | `/orders` | JWT | Get my orders |
| `GET` | `/orders/:id` | JWT | Get order by ID |
| `POST` | `/orders/:id/cancel` | JWT | Cancel order (PENDING only) |
| `GET` | `/orders/admin/all` | Admin | List all orders |
| `GET` | `/orders/admin/:id` | Admin | Get any order by ID |
| `PATCH` | `/orders/admin/:id/status` | Admin | Update order status |

#### DTOs

**CheckoutDto**
```ts
{
  addressId: number;         // required, shipping address ID
  couponCode?: string;       // optional
}
```

**UpdateOrderStatusDto**
```ts
{
  status: OrderStatus;       // PENDING | PAID | SHIPPED | DELIVERED | CANCELLED
}
```

#### Checkout Flow
1. User adds items to cart → `POST /carts/items`
2. User calls checkout → `POST /orders/checkout` with `addressId` and optional `couponCode`
3. Backend: validates cart items, checks stock, applies coupon discount, creates Order + OrderItems, clears cart
4. User creates payment → `POST /payments` with `orderId`

---

### 11. Payments

Payments are linked to orders. Supports multiple payment methods.

#### Entity: `Payment`

| Field | Type | Notes |
|-------|------|-------|
| `id` | `number` (bigint) | PK |
| `orderId` | `number` | FK → Order |
| `method` | `PaymentMethod` | YAPE / PLIN / PAYPAL / CARD |
| `amount` | `number` (decimal) | precision 10,2 |
| `status` | `PaymentStatus` | PENDING / PAID / FAILED |
| `transactionCode` | `string \| null` | max 150 |
| `createdAt` | `Date` | |

#### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/payments` | JWT | Create payment for order |
| `GET` | `/payments/:id` | JWT | Get payment by ID |
| `PATCH` | `/payments/:id/status` | JWT | Update payment status |
| `GET` | `/payments/order/:orderId` | JWT | Get payments for order |
| `GET` | `/payments/admin/all` | Admin | List all payments |
| `GET` | `/payments/admin/:id` | Admin | Get any payment |
| `PATCH` | `/payments/admin/:id/status` | Admin | Update payment status (admin) |

#### DTOs

**CreatePaymentDto**
```ts
{
  orderId: number;             // required
  method: PaymentMethod;       // YAPE | PLIN | PAYPAL | CARD
  amount: number;              // required, >= 0
  transactionCode?: string | null; // optional, max 150
}
```

**UpdatePaymentStatusDto**
```ts
{
  status: PaymentStatus;       // PENDING | PAID | FAILED
  transactionCode?: string | null;
}
```

---

### 12. Coupons

Discount coupons with fixed or percentage types.

#### Entity: `Coupon`

| Field | Type | Notes |
|-------|------|-------|
| `id` | `number` (bigint) | PK |
| `code` | `string` | max 50, unique |
| `discountType` | `DiscountType` | FIXED / PERCENT |
| `discountValue` | `number` (decimal) | precision 10,2 |
| `expiresAt` | `Date` | |

#### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/coupons` | Admin | Create coupon |
| `POST` | `/coupons/validate` | Public | Validate coupon & preview discount |
| `GET` | `/coupons` | Admin | List all coupons |
| `GET` | `/coupons/:id` | Admin | Get coupon by ID |
| `PATCH` | `/coupons/:id` | Admin | Update coupon |
| `DELETE` | `/coupons/:id` | Admin | Delete coupon |

#### DTOs

**CreateCouponDto**
```ts
{
  code: string;                // required, max 50
  discountType: DiscountType;  // FIXED | PERCENT
  discountValue: number;       // >= 0
  expiresAt: string;           // ISO date string
}
```

**ValidateCouponDto**
```ts
{
  code: string;                // required
  subtotal?: number;           // optional, for discount calculation
}
```

**UpdateCouponDto** — PartialType(CreateCouponDto)

---

### 13. Addresses

User shipping/billing addresses.

#### Entity: `Address`

| Field | Type | Notes |
|-------|------|-------|
| `id` | `number` (bigint) | PK |
| `userId` | `number` | FK → User |
| `country` | `string` | max 100 |
| `city` | `string` | max 100 |
| `address` | `string` (text) | full address |
| `zipCode` | `string` | max 20 |
| `createdAt` | `Date` | |

#### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/addresses` | JWT | Create address |
| `GET` | `/addresses` | JWT | Get my addresses |
| `GET` | `/addresses/:id` | JWT | Get address by ID |
| `PATCH` | `/addresses/:id` | JWT | Update address |
| `DELETE` | `/addresses/:id` | JWT | Delete address |

#### DTOs

**CreateAddressDto**
```ts
{
  country: string;     // required, max 100
  city: string;        // required, max 100
  address: string;     // required
  zipCode: string;     // required, max 20
}
```

**UpdateAddressDto** — PartialType(CreateAddressDto)

---

### 14. Subscription Plans

Plans linked to products of type `SUBSCRIPTION`.

#### Entity: `SubscriptionPlan`

| Field | Type | Notes |
|-------|------|-------|
| `id` | `number` (bigint) | PK |
| `productId` | `number` | FK → Product |
| `name` | `string` | max 100 |
| `price` | `number` (decimal) | precision 10,2 |
| `interval` | `SubscriptionInterval` | MONTHLY / YEARLY |
| `duration` | `number` (int) | months |
| `createdAt` | `Date` | |
| `subscriptions` | `Subscription[]` | relation |

#### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/subscription-plans` | Admin | Create plan |
| `GET` | `/subscription-plans` | Public | List all plans |
| `GET` | `/subscription-plans/product/:productId` | Public | Get plans by product |
| `GET` | `/subscription-plans/:id` | Public | Get plan by ID |
| `PATCH` | `/subscription-plans/:id` | Admin | Update plan |
| `DELETE` | `/subscription-plans/:id` | Admin | Delete plan |

#### DTOs

**CreateSubscriptionPlanDto**
```ts
{
  productId: number;
  name: string;                        // max 100
  price: number;                       // >= 0
  interval: SubscriptionInterval;      // MONTHLY | YEARLY
  duration: number;                    // >= 1
}
```

**UpdateSubscriptionPlanDto** — PartialType(CreateSubscriptionPlanDto)

---

### 15. Subscriptions

User subscriptions to plans. Supports active, cancelled, and expired states.

#### Entity: `Subscription`

| Field | Type | Notes |
|-------|------|-------|
| `id` | `number` (bigint) | PK |
| `userId` | `number` | FK → User |
| `subscriptionPlanId` | `number` | FK → SubscriptionPlan |
| `startDate` | `Date` | |
| `endDate` | `Date` | |
| `status` | `SubscriptionStatus` | ACTIVE / CANCELLED / EXPIRED |
| `createdAt` | `Date` | |

#### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/subscriptions` | JWT | Subscribe to a plan |
| `GET` | `/subscriptions` | JWT | Get my subscriptions |
| `GET` | `/subscriptions/active` | JWT | Get my active subscriptions |
| `GET` | `/subscriptions/:id` | JWT | Get subscription by ID |
| `POST` | `/subscriptions/:id/cancel` | JWT | Cancel subscription |
| `GET` | `/subscriptions/admin/all` | Admin | List all subscriptions |
| `GET` | `/subscriptions/admin/:id` | Admin | Get any subscription |

#### DTOs

**CreateSubscriptionDto**
```ts
{
  subscriptionPlanId: number; // required
}
```

---

## Enums Reference

```ts
// Product Types
enum ProductType {
  SIMPLE = 'SIMPLE',
  VARIANT = 'VARIANT',
  SUBSCRIPTION = 'SUBSCRIPTION',
}

// Order Status
enum OrderStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  SHIPPED = 'SHIPPED',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
}

// Payment Method
enum PaymentMethod {
  YAPE = 'YAPE',
  PLIN = 'PLIN',
  PAYPAL = 'PAYPAL',
  CARD = 'CARD',
}

// Payment Status
enum PaymentStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  FAILED = 'FAILED',
}

// Discount Type
enum DiscountType {
  FIXED = 'FIXED',
  PERCENT = 'PERCENT',
}

// Subscription Interval
enum SubscriptionInterval {
  MONTHLY = 'MONTHLY',
  YEARLY = 'YEARLY',
}

// Subscription Status
enum SubscriptionStatus {
  ACTIVE = 'ACTIVE',
  CANCELLED = 'CANCELLED',
  EXPIRED = 'EXPIRED',
}
```

---

## TypeScript Interfaces for Frontend

Copy these interfaces into your frontend project (e.g., `src/types/api.ts`):

```ts
// ─── API Response Wrapper ────────────────────────────────
export interface ApiResponse<T> {
  data: T | null;
  message: string | null;
  path: string;
  statusCode: number;
}

// ─── Auth ────────────────────────────────────────────────
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  phone?: string;
  roleId: number;
}

export interface AuthResponse {
  access_token: string;
}

// ─── Role ────────────────────────────────────────────────
export interface Role {
  id: number;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

// ─── User ────────────────────────────────────────────────
export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  roleId: number;
  role: Role;
  createdAt: string;
  updatedAt: string;
}

// ─── Category ────────────────────────────────────────────
export interface Category {
  id: number;
  name: string;
  slug: string;
  parentId: number | null;
  parent?: Category | null;
  children?: Category[];
  createdAt: string;
}

// ─── Attribute ───────────────────────────────────────────
export interface AttributeValue {
  id: number;
  attributeId: number;
  value: string;
}

export interface Attribute {
  id: number;
  name: string;
  values: AttributeValue[];
}

// ─── Product ─────────────────────────────────────────────
export type ProductType = 'SIMPLE' | 'VARIANT' | 'SUBSCRIPTION';

export interface ProductImage {
  id: number;
  productId: number;
  url: string;
  isMain: boolean;
}

export interface VariantAttributeValue {
  id: number;
  productVariantId: number;
  attributeValueId: number;
  attributeValue?: AttributeValue;
}

export interface ProductVariant {
  id: number;
  productId: number;
  sku: string;
  price: number;
  stock: number;
  imageUrl: string | null;
  createdAt: string;
  variantAttributeValues: VariantAttributeValue[];
}

export interface Product {
  id: number;
  categoryId: number;
  category?: Category;
  name: string;
  description: string | null;
  type: ProductType;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  variants?: ProductVariant[];
  images?: ProductImage[];
  subscriptionPlans?: SubscriptionPlan[];
}

// ─── Cart ────────────────────────────────────────────────
export interface CartItem {
  id: number;
  cartId: number;
  productVariantId: number;
  productVariant?: ProductVariant;
  quantity: number;
}

export interface Cart {
  id: number;
  userId: number;
  createdAt: string;
  items: CartItem[];
}

// ─── Order ───────────────────────────────────────────────
export type OrderStatus = 'PENDING' | 'PAID' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export interface OrderItem {
  id: number;
  orderId: number;
  productVariantId: number;
  productVariant?: ProductVariant;
  price: number;
  quantity: number;
}

export interface Order {
  id: number;
  userId: number;
  user?: User;
  addressId: number;
  address?: Address;
  total: number;
  couponId: number | null;
  status: OrderStatus;
  createdAt: string;
  items: OrderItem[];
}

// ─── Payment ─────────────────────────────────────────────
export type PaymentMethod = 'YAPE' | 'PLIN' | 'PAYPAL' | 'CARD';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED';

export interface Payment {
  id: number;
  orderId: number;
  order?: Order;
  method: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  transactionCode: string | null;
  createdAt: string;
}

// ─── Coupon ──────────────────────────────────────────────
export type DiscountType = 'FIXED' | 'PERCENT';

export interface Coupon {
  id: number;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  expiresAt: string;
}

// ─── Address ─────────────────────────────────────────────
export interface Address {
  id: number;
  userId: number;
  country: string;
  city: string;
  address: string;
  zipCode: string;
  createdAt: string;
}

// ─── Subscription Plan ───────────────────────────────────
export type SubscriptionInterval = 'MONTHLY' | 'YEARLY';

export interface SubscriptionPlan {
  id: number;
  productId: number;
  product?: Product;
  name: string;
  price: number;
  interval: SubscriptionInterval;
  duration: number;
  createdAt: string;
}

// ─── Subscription ────────────────────────────────────────
export type SubscriptionStatus = 'ACTIVE' | 'CANCELLED' | 'EXPIRED';

export interface Subscription {
  id: number;
  userId: number;
  user?: User;
  subscriptionPlanId: number;
  subscriptionPlan?: SubscriptionPlan;
  startDate: string;
  endDate: string;
  status: SubscriptionStatus;
  createdAt: string;
}
```

---

## Frontend Pages Roadmap

Based on the backend API, these are the recommended pages/features to implement:

### Public Pages
| Page | Key Endpoints |
|------|--------------|
| Home / Landing | `GET /products?activeOnly=true`, `GET /categories/roots` |
| Category listing | `GET /categories`, `GET /products?categoryId=X&activeOnly=true` |
| Product detail | `GET /products/:id` (includes variants, images, plans) |
| Login | `POST /auth/login` |
| Register | `POST /auth/register`, `GET /auth/roles-for-registration` |

### Authenticated User Pages
| Page | Key Endpoints |
|------|--------------|
| Profile | `GET /auth/profile` |
| My Addresses | `GET/POST/PATCH/DELETE /addresses` |
| Shopping Cart | `GET /carts`, `POST/PATCH/DELETE /carts/items` |
| Checkout | `POST /orders/checkout` |
| My Orders | `GET /orders`, `GET /orders/:id` |
| Order Detail | `GET /orders/:id`, `POST /orders/:id/cancel` |
| Payment | `POST /payments`, `GET /payments/order/:orderId` |
| My Subscriptions | `GET /subscriptions`, `POST /subscriptions/:id/cancel` |
| Subscribe to Plan | `POST /subscriptions` |

### Admin Dashboard Pages
| Page | Key Endpoints |
|------|--------------|
| Users Management | `GET/POST/PATCH/DELETE /users` |
| Roles Management | `GET/POST/PATCH/DELETE /roles` |
| Categories Management | `GET/POST/PATCH/DELETE /categories` |
| Products Management | `GET/POST/PATCH/DELETE /products` |
| Product Variants | `GET/POST/PATCH/DELETE /products/:id/variants` |
| Product Images | `GET/POST/PATCH/DELETE /products/:id/images` |
| Attributes Management | `GET/POST/PATCH/DELETE /attributes` |
| Orders Management | `GET /orders/admin/all`, `PATCH /orders/admin/:id/status` |
| Payments Management | `GET /payments/admin/all`, `PATCH /payments/admin/:id/status` |
| Coupons Management | `GET/POST/PATCH/DELETE /coupons` |
| Subscription Plans | `GET/POST/PATCH/DELETE /subscription-plans` |
| Subscriptions (all) | `GET /subscriptions/admin/all` |
