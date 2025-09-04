import { db } from '../db';
import { ordersTable } from '../db/schema';
import { type Order } from '../schema';
import { desc } from 'drizzle-orm';

export const getOrders = async (): Promise<Order[]> => {
  try {
    // Fetch all orders ordered by creation date (newest first)
    const results = await db.select()
      .from(ordersTable)
      .orderBy(desc(ordersTable.created_at))
      .execute();

    // Convert numeric fields back to numbers
    return results.map(order => ({
      ...order,
      total_amount: parseFloat(order.total_amount),
      delivery_fee: parseFloat(order.delivery_fee)
    }));
  } catch (error) {
    console.error('Failed to fetch orders:', error);
    throw error;
  }
};