-- IMPORTANT:
-- 1. Take a verified database backup before running this script.
-- 2. Run against the existing onlineshoppingapi database.
-- 3. Review existing data and duplicate values before adding UNIQUE constraints.
-- 4. Run this migration before starting the application with JPA_DDL_AUTO=validate.
--
-- Financial values are now stored as DECIMAL rather than FLOAT/DOUBLE/INTEGER.
ALTER TABLE item
    MODIFY COLUMN ItemPrice DECIMAL(12,2) NOT NULL;

ALTER TABLE itemorder
    MODIFY COLUMN totalamount DECIMAL(12,2) NOT NULL;

ALTER TABLE itemorderdetails
    MODIFY COLUMN price DECIMAL(12,2) NOT NULL,
    MODIFY COLUMN itemvalue DECIMAL(12,2) NOT NULL;

ALTER TABLE payments
    MODIFY COLUMN amount DECIMAL(12,2) NOT NULL;

-- The application now stores the user language array as MySQL JSON.
-- Validate/convert the existing values before applying this statement:
-- ALTER TABLE users MODIFY COLUMN language JSON NULL;

-- Review duplicate values before applying these uniqueness constraints.
-- If any duplicate rows exist, reconcile them before uncommenting/running these statements.
ALTER TABLE itemorder
    ADD CONSTRAINT uk_itemorder_razorpay_order UNIQUE (razorpayOrderId);

ALTER TABLE payments
    ADD CONSTRAINT uk_payments_razorpay_payment UNIQUE (razorpayPaymentId);

ALTER TABLE payments
    ADD CONSTRAINT uk_payments_order UNIQUE (orderid);

-- The updated entity maps this field to created_at. If the old schema does not
-- already contain created_at, add it before application startup:
-- ALTER TABLE itemorder ADD COLUMN created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6);

-- Normalize roles. Promote a trusted administrator explicitly after reviewing
-- the account; do not accept role values from public registration requests.
UPDATE users SET role = 'CUSTOMER'
WHERE role IS NULL OR UPPER(role) NOT IN ('CUSTOMER', 'ADMIN');

-- Passwords created through the old legacy endpoint may be stored as plain text.
-- Do NOT run an automatic conversion. Force those users through a password reset
-- and ensure all persisted credentials use BCrypt hashes.
