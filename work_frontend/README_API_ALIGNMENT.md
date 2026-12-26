# Frontend/API alignment notes

This React application is aligned with the Spring Boot `onlineshoppingapi` project.

## Local setup
1. Start the Spring Boot backend (default `http://localhost:8186`).
2. Start MySQL and configure the backend environment/application properties.
3. Copy `.env.example` to `.env` if you need a different backend URL. The React default is `http://localhost:8186/api`.
4. Run `npm install`, then `npm start`.

## API routes used by this frontend
- Authentication: `POST /api/auth/signup`, `POST /api/auth/login`
- User profile: `GET /api/users/me`
- Categories: `GET /api/category`, `GET /api/category/{id}`, `POST /api/category`, `PUT /api/category/{id}`, `DELETE /api/category/{id}`
- Items: `GET /api/item`, `GET /api/item/{id}`, `POST /api/item`, `PUT /api/item/{id}`, `DELETE /api/item/{id}`
- Orders: `GET /api/orders/mine`, `GET /api/orders/{id}`, admin `GET /api/orders/admin/all`
- Order lines: `GET /api/orderdetails/order/{orderId}`, admin `GET /api/orderdetails/admin/all`
- Payment: `POST /api/payment/createorder`, `POST /api/payment/confirmpayment`

## Authentication
The login response is `{ token, expiresIn, user }`. The app saves the JWT and attaches it as a Bearer token to protected requests. Roles are checked case-insensitively (`ADMIN` / `CUSTOMER`).

## Simplified CRUD boundaries
Categories and products support full CRUD. Orders and order lines are intentionally read-only in the frontend because the API does not provide order create/edit/delete endpoints; order creation is part of the payment workflow. Payments are created and confirmed only through the payment endpoints.

## Product fields
The backend product model has `itemId`, `itemName`, `itemPrice`, and `category` (with `categoryId`, `categoryName`, `categoryDesc`). It does not currently expose an image filename, so the storefront uses a placeholder instead of requesting missing image files.

## Checkout and session behaviour
- An expired token (HTTP 401) signs the user out; products and categories still load. Tokens are not sent to `/api/auth/**`.
- The cart is saved in the browser, limited to 50 products and quantity 99, and cleared on logout.
- If `confirmpayment` fails, the Razorpay response is kept and Pay is disabled until "Retry verification" succeeds or the user dismisses it.
- `/orders` and `/orders/:orderId` show the customer's order history and invoice.
