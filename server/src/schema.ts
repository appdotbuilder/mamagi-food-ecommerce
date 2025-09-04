import { z } from 'zod';

// Enums
export const orderStatusEnum = z.enum(['order_received', 'being_prepared', 'being_delivered', 'delivered']);
export const paymentMethodEnum = z.enum(['cod', 'bank_transfer']);
export const paymentStatusEnum = z.enum(['pending', 'paid', 'failed']);

// Category schema
export const categorySchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  image_url: z.string().nullable(),
  is_active: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Category = z.infer<typeof categorySchema>;

// Product schema
export const productSchema = z.object({
  id: z.number(),
  category_id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  base_price: z.number(),
  image_url: z.string().nullable(),
  is_active: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Product = z.infer<typeof productSchema>;

// Product variation schema (e.g., small, medium, large)
export const productVariationSchema = z.object({
  id: z.number(),
  product_id: z.number(),
  name: z.string(),
  price_modifier: z.number(), // Amount to add/subtract from base price
  is_active: z.boolean(),
  created_at: z.coerce.date()
});

export type ProductVariation = z.infer<typeof productVariationSchema>;

// Add-on schema (e.g., extra sauce)
export const addonSchema = z.object({
  id: z.number(),
  name: z.string(),
  price: z.number(),
  is_active: z.boolean(),
  created_at: z.coerce.date()
});

export type Addon = z.infer<typeof addonSchema>;

// Product-addon relationship
export const productAddonSchema = z.object({
  id: z.number(),
  product_id: z.number(),
  addon_id: z.number(),
  created_at: z.coerce.date()
});

export type ProductAddon = z.infer<typeof productAddonSchema>;

// Delivery area schema
export const deliveryAreaSchema = z.object({
  id: z.number(),
  name: z.string(),
  delivery_fee: z.number(),
  is_active: z.boolean(),
  created_at: z.coerce.date()
});

export type DeliveryArea = z.infer<typeof deliveryAreaSchema>;

// Customer schema
export const customerSchema = z.object({
  id: z.number(),
  name: z.string(),
  phone: z.string(),
  email: z.string().nullable(),
  address: z.string(),
  delivery_area_id: z.number(),
  created_at: z.coerce.date()
});

export type Customer = z.infer<typeof customerSchema>;

// Order schema
export const orderSchema = z.object({
  id: z.number(),
  customer_id: z.number(),
  delivery_area_id: z.number(),
  total_amount: z.number(),
  delivery_fee: z.number(),
  status: orderStatusEnum,
  payment_method: paymentMethodEnum,
  payment_status: paymentStatusEnum,
  notes: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Order = z.infer<typeof orderSchema>;

// Order item schema
export const orderItemSchema = z.object({
  id: z.number(),
  order_id: z.number(),
  product_id: z.number(),
  product_variation_id: z.number().nullable(),
  quantity: z.number().int(),
  unit_price: z.number(),
  total_price: z.number(),
  created_at: z.coerce.date()
});

export type OrderItem = z.infer<typeof orderItemSchema>;

// Order item addon schema
export const orderItemAddonSchema = z.object({
  id: z.number(),
  order_item_id: z.number(),
  addon_id: z.number(),
  quantity: z.number().int(),
  unit_price: z.number(),
  total_price: z.number(),
  created_at: z.coerce.date()
});

export type OrderItemAddon = z.infer<typeof orderItemAddonSchema>;

// Input schemas for creating entities
export const createCategoryInputSchema = z.object({
  name: z.string().min(1),
  description: z.string().nullable(),
  image_url: z.string().nullable(),
  is_active: z.boolean().default(true)
});

export type CreateCategoryInput = z.infer<typeof createCategoryInputSchema>;

export const createProductInputSchema = z.object({
  category_id: z.number(),
  name: z.string().min(1),
  description: z.string().nullable(),
  base_price: z.number().positive(),
  image_url: z.string().nullable(),
  is_active: z.boolean().default(true)
});

export type CreateProductInput = z.infer<typeof createProductInputSchema>;

export const createProductVariationInputSchema = z.object({
  product_id: z.number(),
  name: z.string().min(1),
  price_modifier: z.number(),
  is_active: z.boolean().default(true)
});

export type CreateProductVariationInput = z.infer<typeof createProductVariationInputSchema>;

export const createAddonInputSchema = z.object({
  name: z.string().min(1),
  price: z.number().nonnegative(),
  is_active: z.boolean().default(true)
});

export type CreateAddonInput = z.infer<typeof createAddonInputSchema>;

export const createDeliveryAreaInputSchema = z.object({
  name: z.string().min(1),
  delivery_fee: z.number().nonnegative(),
  is_active: z.boolean().default(true)
});

export type CreateDeliveryAreaInput = z.infer<typeof createDeliveryAreaInputSchema>;

export const createCustomerInputSchema = z.object({
  name: z.string().min(1),
  phone: z.string().min(1),
  email: z.string().email().nullable(),
  address: z.string().min(1),
  delivery_area_id: z.number()
});

export type CreateCustomerInput = z.infer<typeof createCustomerInputSchema>;

export const createOrderInputSchema = z.object({
  customer_id: z.number(),
  delivery_area_id: z.number(),
  payment_method: paymentMethodEnum,
  notes: z.string().nullable(),
  items: z.array(z.object({
    product_id: z.number(),
    product_variation_id: z.number().nullable(),
    quantity: z.number().int().positive(),
    addons: z.array(z.object({
      addon_id: z.number(),
      quantity: z.number().int().positive()
    })).default([])
  })).min(1)
});

export type CreateOrderInput = z.infer<typeof createOrderInputSchema>;

// Update schemas
export const updateOrderStatusInputSchema = z.object({
  id: z.number(),
  status: orderStatusEnum
});

export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusInputSchema>;

export const updatePaymentStatusInputSchema = z.object({
  id: z.number(),
  payment_status: paymentStatusEnum
});

export type UpdatePaymentStatusInput = z.infer<typeof updatePaymentStatusInputSchema>;

export const updateCategoryInputSchema = z.object({
  id: z.number(),
  name: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  image_url: z.string().nullable().optional(),
  is_active: z.boolean().optional()
});

export type UpdateCategoryInput = z.infer<typeof updateCategoryInputSchema>;

export const updateProductInputSchema = z.object({
  id: z.number(),
  category_id: z.number().optional(),
  name: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  base_price: z.number().positive().optional(),
  image_url: z.string().nullable().optional(),
  is_active: z.boolean().optional()
});

export type UpdateProductInput = z.infer<typeof updateProductInputSchema>;

// Query schemas
export const getOrdersByStatusInputSchema = z.object({
  status: orderStatusEnum.optional()
});

export type GetOrdersByStatusInput = z.infer<typeof getOrdersByStatusInputSchema>;

export const getDailySalesInputSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), // YYYY-MM-DD format
});

export type GetDailySalesInput = z.infer<typeof getDailySalesInputSchema>;

export const getProductsByCategoryInputSchema = z.object({
  category_id: z.number().optional()
});

export type GetProductsByCategoryInput = z.infer<typeof getProductsByCategoryInputSchema>;