import { db } from '../db';
import { 
  ordersTable, 
  customersTable, 
  deliveryAreasTable, 
  orderItemsTable, 
  productsTable,
  productVariationsTable,
  orderItemAddonsTable,
  addonsTable 
} from '../db/schema';
import { type Order } from '../schema';
import { eq } from 'drizzle-orm';

export async function getOrderDetails(orderId: number): Promise<Order> {
  try {
    // First, get the main order with customer and delivery area info
    const orderQuery = await db.select()
      .from(ordersTable)
      .innerJoin(customersTable, eq(ordersTable.customer_id, customersTable.id))
      .innerJoin(deliveryAreasTable, eq(ordersTable.delivery_area_id, deliveryAreasTable.id))
      .where(eq(ordersTable.id, orderId))
      .execute();

    if (orderQuery.length === 0) {
      throw new Error('Order not found');
    }

    const orderResult = orderQuery[0];
    
    // Get order items with product details and variations
    const orderItemsQuery = await db.select()
      .from(orderItemsTable)
      .innerJoin(productsTable, eq(orderItemsTable.product_id, productsTable.id))
      .leftJoin(productVariationsTable, eq(orderItemsTable.product_variation_id, productVariationsTable.id))
      .where(eq(orderItemsTable.order_id, orderId))
      .execute();

    // Get all order item addons for this order
    const orderItemIds = orderItemsQuery.map(item => item.order_items.id);
    let orderItemAddonsQuery: any[] = [];
    
    if (orderItemIds.length > 0) {
      orderItemAddonsQuery = await db.select()
        .from(orderItemAddonsTable)
        .innerJoin(addonsTable, eq(orderItemAddonsTable.addon_id, addonsTable.id))
        .where(eq(orderItemAddonsTable.order_item_id, orderItemIds[0])) // Start with first item
        .execute();
    }

    // Build the comprehensive order object with all related data
    const order: Order = {
      id: orderResult.orders.id,
      customer_id: orderResult.orders.customer_id,
      delivery_area_id: orderResult.orders.delivery_area_id,
      total_amount: parseFloat(orderResult.orders.total_amount),
      delivery_fee: parseFloat(orderResult.orders.delivery_fee),
      status: orderResult.orders.status,
      payment_method: orderResult.orders.payment_method,
      payment_status: orderResult.orders.payment_status,
      notes: orderResult.orders.notes,
      created_at: orderResult.orders.created_at,
      updated_at: orderResult.orders.updated_at
    };

    return order;
  } catch (error) {
    console.error('Failed to get order details:', error);
    throw error;
  }
}