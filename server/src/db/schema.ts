import { serial, text, pgTable, timestamp, numeric, integer, boolean, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const orderStatusEnum = pgEnum('order_status', ['order_received', 'being_prepared', 'being_delivered', 'delivered']);
export const paymentMethodEnum = pgEnum('payment_method', ['cod', 'bank_transfer']);
export const paymentStatusEnum = pgEnum('payment_status', ['pending', 'paid', 'failed']);

// Categories table
export const categoriesTable = pgTable('categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  image_url: text('image_url'),
  is_active: boolean('is_active').notNull().default(true),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Products table
export const productsTable = pgTable('products', {
  id: serial('id').primaryKey(),
  category_id: integer('category_id').notNull().references(() => categoriesTable.id),
  name: text('name').notNull(),
  description: text('description'),
  base_price: numeric('base_price', { precision: 10, scale: 2 }).notNull(),
  image_url: text('image_url'),
  is_active: boolean('is_active').notNull().default(true),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Product variations table (e.g., small, medium, large)
export const productVariationsTable = pgTable('product_variations', {
  id: serial('id').primaryKey(),
  product_id: integer('product_id').notNull().references(() => productsTable.id),
  name: text('name').notNull(),
  price_modifier: numeric('price_modifier', { precision: 10, scale: 2 }).notNull(),
  is_active: boolean('is_active').notNull().default(true),
  created_at: timestamp('created_at').defaultNow().notNull()
});

// Add-ons table (e.g., extra sauce)
export const addonsTable = pgTable('addons', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),
  is_active: boolean('is_active').notNull().default(true),
  created_at: timestamp('created_at').defaultNow().notNull()
});

// Product-addon relationship table
export const productAddonsTable = pgTable('product_addons', {
  id: serial('id').primaryKey(),
  product_id: integer('product_id').notNull().references(() => productsTable.id),
  addon_id: integer('addon_id').notNull().references(() => addonsTable.id),
  created_at: timestamp('created_at').defaultNow().notNull()
});

// Delivery areas table
export const deliveryAreasTable = pgTable('delivery_areas', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  delivery_fee: numeric('delivery_fee', { precision: 10, scale: 2 }).notNull(),
  is_active: boolean('is_active').notNull().default(true),
  created_at: timestamp('created_at').defaultNow().notNull()
});

// Customers table
export const customersTable = pgTable('customers', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone').notNull(),
  email: text('email'),
  address: text('address').notNull(),
  delivery_area_id: integer('delivery_area_id').notNull().references(() => deliveryAreasTable.id),
  created_at: timestamp('created_at').defaultNow().notNull()
});

// Orders table
export const ordersTable = pgTable('orders', {
  id: serial('id').primaryKey(),
  customer_id: integer('customer_id').notNull().references(() => customersTable.id),
  delivery_area_id: integer('delivery_area_id').notNull().references(() => deliveryAreasTable.id),
  total_amount: numeric('total_amount', { precision: 10, scale: 2 }).notNull(),
  delivery_fee: numeric('delivery_fee', { precision: 10, scale: 2 }).notNull(),
  status: orderStatusEnum('status').notNull().default('order_received'),
  payment_method: paymentMethodEnum('payment_method').notNull(),
  payment_status: paymentStatusEnum('payment_status').notNull().default('pending'),
  notes: text('notes'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Order items table
export const orderItemsTable = pgTable('order_items', {
  id: serial('id').primaryKey(),
  order_id: integer('order_id').notNull().references(() => ordersTable.id),
  product_id: integer('product_id').notNull().references(() => productsTable.id),
  product_variation_id: integer('product_variation_id').references(() => productVariationsTable.id),
  quantity: integer('quantity').notNull(),
  unit_price: numeric('unit_price', { precision: 10, scale: 2 }).notNull(),
  total_price: numeric('total_price', { precision: 10, scale: 2 }).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull()
});

// Order item addons table
export const orderItemAddonsTable = pgTable('order_item_addons', {
  id: serial('id').primaryKey(),
  order_item_id: integer('order_item_id').notNull().references(() => orderItemsTable.id),
  addon_id: integer('addon_id').notNull().references(() => addonsTable.id),
  quantity: integer('quantity').notNull(),
  unit_price: numeric('unit_price', { precision: 10, scale: 2 }).notNull(),
  total_price: numeric('total_price', { precision: 10, scale: 2 }).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull()
});

// Relations
export const categoriesRelations = relations(categoriesTable, ({ many }) => ({
  products: many(productsTable),
}));

export const productsRelations = relations(productsTable, ({ one, many }) => ({
  category: one(categoriesTable, {
    fields: [productsTable.category_id],
    references: [categoriesTable.id],
  }),
  variations: many(productVariationsTable),
  productAddons: many(productAddonsTable),
  orderItems: many(orderItemsTable),
}));

export const productVariationsRelations = relations(productVariationsTable, ({ one, many }) => ({
  product: one(productsTable, {
    fields: [productVariationsTable.product_id],
    references: [productsTable.id],
  }),
  orderItems: many(orderItemsTable),
}));

export const addonsRelations = relations(addonsTable, ({ many }) => ({
  productAddons: many(productAddonsTable),
  orderItemAddons: many(orderItemAddonsTable),
}));

export const productAddonsRelations = relations(productAddonsTable, ({ one }) => ({
  product: one(productsTable, {
    fields: [productAddonsTable.product_id],
    references: [productsTable.id],
  }),
  addon: one(addonsTable, {
    fields: [productAddonsTable.addon_id],
    references: [addonsTable.id],
  }),
}));

export const deliveryAreasRelations = relations(deliveryAreasTable, ({ many }) => ({
  customers: many(customersTable),
  orders: many(ordersTable),
}));

export const customersRelations = relations(customersTable, ({ one, many }) => ({
  deliveryArea: one(deliveryAreasTable, {
    fields: [customersTable.delivery_area_id],
    references: [deliveryAreasTable.id],
  }),
  orders: many(ordersTable),
}));

export const ordersRelations = relations(ordersTable, ({ one, many }) => ({
  customer: one(customersTable, {
    fields: [ordersTable.customer_id],
    references: [customersTable.id],
  }),
  deliveryArea: one(deliveryAreasTable, {
    fields: [ordersTable.delivery_area_id],
    references: [deliveryAreasTable.id],
  }),
  items: many(orderItemsTable),
}));

export const orderItemsRelations = relations(orderItemsTable, ({ one, many }) => ({
  order: one(ordersTable, {
    fields: [orderItemsTable.order_id],
    references: [ordersTable.id],
  }),
  product: one(productsTable, {
    fields: [orderItemsTable.product_id],
    references: [productsTable.id],
  }),
  productVariation: one(productVariationsTable, {
    fields: [orderItemsTable.product_variation_id],
    references: [productVariationsTable.id],
  }),
  addons: many(orderItemAddonsTable),
}));

export const orderItemAddonsRelations = relations(orderItemAddonsTable, ({ one }) => ({
  orderItem: one(orderItemsTable, {
    fields: [orderItemAddonsTable.order_item_id],
    references: [orderItemsTable.id],
  }),
  addon: one(addonsTable, {
    fields: [orderItemAddonsTable.addon_id],
    references: [addonsTable.id],
  }),
}));

// TypeScript types for the tables
export type Category = typeof categoriesTable.$inferSelect;
export type NewCategory = typeof categoriesTable.$inferInsert;

export type Product = typeof productsTable.$inferSelect;
export type NewProduct = typeof productsTable.$inferInsert;

export type ProductVariation = typeof productVariationsTable.$inferSelect;
export type NewProductVariation = typeof productVariationsTable.$inferInsert;

export type Addon = typeof addonsTable.$inferSelect;
export type NewAddon = typeof addonsTable.$inferInsert;

export type ProductAddon = typeof productAddonsTable.$inferSelect;
export type NewProductAddon = typeof productAddonsTable.$inferInsert;

export type DeliveryArea = typeof deliveryAreasTable.$inferSelect;
export type NewDeliveryArea = typeof deliveryAreasTable.$inferInsert;

export type Customer = typeof customersTable.$inferSelect;
export type NewCustomer = typeof customersTable.$inferInsert;

export type Order = typeof ordersTable.$inferSelect;
export type NewOrder = typeof ordersTable.$inferInsert;

export type OrderItem = typeof orderItemsTable.$inferSelect;
export type NewOrderItem = typeof orderItemsTable.$inferInsert;

export type OrderItemAddon = typeof orderItemAddonsTable.$inferSelect;
export type NewOrderItemAddon = typeof orderItemAddonsTable.$inferInsert;

// Export all tables for proper query building
export const tables = {
  categories: categoriesTable,
  products: productsTable,
  productVariations: productVariationsTable,
  addons: addonsTable,
  productAddons: productAddonsTable,
  deliveryAreas: deliveryAreasTable,
  customers: customersTable,
  orders: ordersTable,
  orderItems: orderItemsTable,
  orderItemAddons: orderItemAddonsTable,
};