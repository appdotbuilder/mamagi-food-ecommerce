import { db } from '../db';
import { ordersTable } from '../db/schema';
import { type GetDailySalesInput } from '../schema';
import { eq, and, gte, lt, sum, count } from 'drizzle-orm';

export interface DailySalesData {
  date: string;
  total_orders: number;
  total_revenue: number;
  total_delivery_fees: number;
  orders_by_status: {
    order_received: number;
    being_prepared: number;
    being_delivered: number;
    delivered: number;
  };
  payment_methods: {
    cod: number;
    bank_transfer: number;
  };
}

export async function getDailySales(input: GetDailySalesInput): Promise<DailySalesData> {
  try {
    // Parse the input date and create date range for the day
    const targetDate = new Date(input.date);
    const startOfDay = new Date(targetDate);
    startOfDay.setUTCHours(0, 0, 0, 0);
    
    const endOfDay = new Date(targetDate);
    endOfDay.setUTCHours(23, 59, 59, 999);

    // Get all orders for the specified date
    const orders = await db.select()
      .from(ordersTable)
      .where(
        and(
          gte(ordersTable.created_at, startOfDay),
          lt(ordersTable.created_at, endOfDay)
        )
      )
      .execute();

    // Calculate totals
    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((sum, order) => sum + parseFloat(order.total_amount), 0);
    const totalDeliveryFees = orders.reduce((sum, order) => sum + parseFloat(order.delivery_fee), 0);

    // Calculate orders by status
    const ordersByStatus = {
      order_received: orders.filter(order => order.status === 'order_received').length,
      being_prepared: orders.filter(order => order.status === 'being_prepared').length,
      being_delivered: orders.filter(order => order.status === 'being_delivered').length,
      delivered: orders.filter(order => order.status === 'delivered').length
    };

    // Calculate payment methods breakdown
    const paymentMethods = {
      cod: orders.filter(order => order.payment_method === 'cod').length,
      bank_transfer: orders.filter(order => order.payment_method === 'bank_transfer').length
    };

    return {
      date: input.date,
      total_orders: totalOrders,
      total_revenue: totalRevenue,
      total_delivery_fees: totalDeliveryFees,
      orders_by_status: ordersByStatus,
      payment_methods: paymentMethods
    };
  } catch (error) {
    console.error('Get daily sales failed:', error);
    throw error;
  }
}