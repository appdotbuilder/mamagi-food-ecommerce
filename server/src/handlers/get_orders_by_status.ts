import { db } from '../db';
import { ordersTable } from '../db/schema';
import { type GetOrdersByStatusInput, type Order } from '../schema';
import { eq } from 'drizzle-orm';

export const getOrdersByStatus = async (input: GetOrdersByStatusInput): Promise<Order[]> => {
  try {
    // Build query conditionally based on whether status is provided
    const baseQuery = db.select().from(ordersTable);
    
    const query = input.status 
      ? baseQuery.where(eq(ordersTable.status, input.status))
      : baseQuery;

    const results = await query.execute();

    // Convert numeric fields from strings to numbers before returning
    return results.map(order => ({
      ...order,
      total_amount: parseFloat(order.total_amount),
      delivery_fee: parseFloat(order.delivery_fee)
    }));
  } catch (error) {
    console.error('Failed to fetch orders by status:', error);
    throw error;
  }
};