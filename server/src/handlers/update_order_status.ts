import { db } from '../db';
import { ordersTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type UpdateOrderStatusInput, type Order } from '../schema';

export async function updateOrderStatus(input: UpdateOrderStatusInput): Promise<Order> {
  try {
    // Update the order status and updated_at timestamp
    const result = await db.update(ordersTable)
      .set({ 
        status: input.status,
        updated_at: new Date()
      })
      .where(eq(ordersTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Order with id ${input.id} not found`);
    }

    const order = result[0];
    
    // Convert numeric fields back to numbers before returning
    return {
      ...order,
      total_amount: parseFloat(order.total_amount),
      delivery_fee: parseFloat(order.delivery_fee)
    };
  } catch (error) {
    console.error('Order status update failed:', error);
    throw error;
  }
}