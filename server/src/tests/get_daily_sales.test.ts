import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { ordersTable, customersTable, deliveryAreasTable, categoriesTable } from '../db/schema';
import { type GetDailySalesInput } from '../schema';
import { getDailySales } from '../handlers/get_daily_sales';

// Test setup data
const testDeliveryArea = {
  name: 'Test Area',
  delivery_fee: '5.00',
  is_active: true
};

const testCustomer = {
  name: 'Test Customer',
  phone: '123456789',
  email: 'test@example.com',
  address: 'Test Address',
  delivery_area_id: 1
};

describe('getDailySales', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty sales data for date with no orders', async () => {
    const input: GetDailySalesInput = {
      date: '2024-01-01'
    };

    const result = await getDailySales(input);

    expect(result.date).toEqual('2024-01-01');
    expect(result.total_orders).toEqual(0);
    expect(result.total_revenue).toEqual(0);
    expect(result.total_delivery_fees).toEqual(0);
    expect(result.orders_by_status.order_received).toEqual(0);
    expect(result.orders_by_status.being_prepared).toEqual(0);
    expect(result.orders_by_status.being_delivered).toEqual(0);
    expect(result.orders_by_status.delivered).toEqual(0);
    expect(result.payment_methods.cod).toEqual(0);
    expect(result.payment_methods.bank_transfer).toEqual(0);
  });

  it('should calculate correct sales data for single order', async () => {
    // Create prerequisite data
    const deliveryArea = await db.insert(deliveryAreasTable)
      .values(testDeliveryArea)
      .returning()
      .execute();

    const customer = await db.insert(customersTable)
      .values({ ...testCustomer, delivery_area_id: deliveryArea[0].id })
      .returning()
      .execute();

    // Create order for specific date
    const targetDate = new Date('2024-01-15T10:30:00Z');
    await db.insert(ordersTable)
      .values({
        customer_id: customer[0].id,
        delivery_area_id: deliveryArea[0].id,
        total_amount: '25.50',
        delivery_fee: '5.00',
        status: 'order_received',
        payment_method: 'cod',
        payment_status: 'pending',
        notes: 'Test order',
        created_at: targetDate,
        updated_at: targetDate
      })
      .execute();

    const input: GetDailySalesInput = {
      date: '2024-01-15'
    };

    const result = await getDailySales(input);

    expect(result.date).toEqual('2024-01-15');
    expect(result.total_orders).toEqual(1);
    expect(result.total_revenue).toEqual(25.50);
    expect(result.total_delivery_fees).toEqual(5.00);
    expect(result.orders_by_status.order_received).toEqual(1);
    expect(result.orders_by_status.being_prepared).toEqual(0);
    expect(result.orders_by_status.being_delivered).toEqual(0);
    expect(result.orders_by_status.delivered).toEqual(0);
    expect(result.payment_methods.cod).toEqual(1);
    expect(result.payment_methods.bank_transfer).toEqual(0);
  });

  it('should calculate correct sales data for multiple orders with different statuses and payment methods', async () => {
    // Create prerequisite data
    const deliveryArea = await db.insert(deliveryAreasTable)
      .values(testDeliveryArea)
      .returning()
      .execute();

    const customer = await db.insert(customersTable)
      .values({ ...testCustomer, delivery_area_id: deliveryArea[0].id })
      .returning()
      .execute();

    // Create multiple orders for the same date
    const targetDate = new Date('2024-02-20T12:00:00Z');
    
    const orders = [
      {
        customer_id: customer[0].id,
        delivery_area_id: deliveryArea[0].id,
        total_amount: '30.00',
        delivery_fee: '5.00',
        status: 'order_received' as const,
        payment_method: 'cod' as const,
        payment_status: 'pending' as const,
        created_at: targetDate,
        updated_at: targetDate
      },
      {
        customer_id: customer[0].id,
        delivery_area_id: deliveryArea[0].id,
        total_amount: '45.75',
        delivery_fee: '7.50',
        status: 'being_prepared' as const,
        payment_method: 'bank_transfer' as const,
        payment_status: 'paid' as const,
        created_at: new Date('2024-02-20T14:30:00Z'),
        updated_at: new Date('2024-02-20T14:30:00Z')
      },
      {
        customer_id: customer[0].id,
        delivery_area_id: deliveryArea[0].id,
        total_amount: '22.25',
        delivery_fee: '5.00',
        status: 'delivered' as const,
        payment_method: 'cod' as const,
        payment_status: 'paid' as const,
        created_at: new Date('2024-02-20T16:45:00Z'),
        updated_at: new Date('2024-02-20T16:45:00Z')
      }
    ];

    for (const order of orders) {
      await db.insert(ordersTable).values(order).execute();
    }

    const input: GetDailySalesInput = {
      date: '2024-02-20'
    };

    const result = await getDailySales(input);

    expect(result.date).toEqual('2024-02-20');
    expect(result.total_orders).toEqual(3);
    expect(result.total_revenue).toEqual(98.00); // 30.00 + 45.75 + 22.25
    expect(result.total_delivery_fees).toEqual(17.50); // 5.00 + 7.50 + 5.00
    expect(result.orders_by_status.order_received).toEqual(1);
    expect(result.orders_by_status.being_prepared).toEqual(1);
    expect(result.orders_by_status.being_delivered).toEqual(0);
    expect(result.orders_by_status.delivered).toEqual(1);
    expect(result.payment_methods.cod).toEqual(2);
    expect(result.payment_methods.bank_transfer).toEqual(1);
  });

  it('should only include orders from the specified date', async () => {
    // Create prerequisite data
    const deliveryArea = await db.insert(deliveryAreasTable)
      .values(testDeliveryArea)
      .returning()
      .execute();

    const customer = await db.insert(customersTable)
      .values({ ...testCustomer, delivery_area_id: deliveryArea[0].id })
      .returning()
      .execute();

    // Create orders for different dates
    const orders = [
      {
        customer_id: customer[0].id,
        delivery_area_id: deliveryArea[0].id,
        total_amount: '20.00',
        delivery_fee: '5.00',
        status: 'delivered' as const,
        payment_method: 'cod' as const,
        payment_status: 'paid' as const,
        created_at: new Date('2024-03-10T10:00:00Z'), // Day before
        updated_at: new Date('2024-03-10T10:00:00Z')
      },
      {
        customer_id: customer[0].id,
        delivery_area_id: deliveryArea[0].id,
        total_amount: '35.00',
        delivery_fee: '6.00',
        status: 'delivered' as const,
        payment_method: 'bank_transfer' as const,
        payment_status: 'paid' as const,
        created_at: new Date('2024-03-11T15:00:00Z'), // Target date
        updated_at: new Date('2024-03-11T15:00:00Z')
      },
      {
        customer_id: customer[0].id,
        delivery_area_id: deliveryArea[0].id,
        total_amount: '28.50',
        delivery_fee: '4.50',
        status: 'order_received' as const,
        payment_method: 'cod' as const,
        payment_status: 'pending' as const,
        created_at: new Date('2024-03-12T08:00:00Z'), // Day after
        updated_at: new Date('2024-03-12T08:00:00Z')
      }
    ];

    for (const order of orders) {
      await db.insert(ordersTable).values(order).execute();
    }

    const input: GetDailySalesInput = {
      date: '2024-03-11'
    };

    const result = await getDailySales(input);

    // Should only include the order from 2024-03-11
    expect(result.date).toEqual('2024-03-11');
    expect(result.total_orders).toEqual(1);
    expect(result.total_revenue).toEqual(35.00);
    expect(result.total_delivery_fees).toEqual(6.00);
    expect(result.orders_by_status.delivered).toEqual(1);
    expect(result.payment_methods.bank_transfer).toEqual(1);
    expect(result.payment_methods.cod).toEqual(0);
  });

  it('should handle orders created at different times within the same day', async () => {
    // Create prerequisite data
    const deliveryArea = await db.insert(deliveryAreasTable)
      .values(testDeliveryArea)
      .returning()
      .execute();

    const customer = await db.insert(customersTable)
      .values({ ...testCustomer, delivery_area_id: deliveryArea[0].id })
      .returning()
      .execute();

    // Create orders at different times throughout the day
    const orders = [
      {
        customer_id: customer[0].id,
        delivery_area_id: deliveryArea[0].id,
        total_amount: '15.00',
        delivery_fee: '3.00',
        status: 'delivered' as const,
        payment_method: 'cod' as const,
        payment_status: 'paid' as const,
        created_at: new Date('2024-04-05T00:30:00Z'), // Early morning
        updated_at: new Date('2024-04-05T00:30:00Z')
      },
      {
        customer_id: customer[0].id,
        delivery_area_id: deliveryArea[0].id,
        total_amount: '42.00',
        delivery_fee: '8.00',
        status: 'being_delivered' as const,
        payment_method: 'bank_transfer' as const,
        payment_status: 'paid' as const,
        created_at: new Date('2024-04-05T12:15:00Z'), // Midday
        updated_at: new Date('2024-04-05T12:15:00Z')
      },
      {
        customer_id: customer[0].id,
        delivery_area_id: deliveryArea[0].id,
        total_amount: '18.75',
        delivery_fee: '4.25',
        status: 'being_prepared' as const,
        payment_method: 'cod' as const,
        payment_status: 'pending' as const,
        created_at: new Date('2024-04-05T23:45:00Z'), // Late evening
        updated_at: new Date('2024-04-05T23:45:00Z')
      }
    ];

    for (const order of orders) {
      await db.insert(ordersTable).values(order).execute();
    }

    const input: GetDailySalesInput = {
      date: '2024-04-05'
    };

    const result = await getDailySales(input);

    expect(result.date).toEqual('2024-04-05');
    expect(result.total_orders).toEqual(3);
    expect(result.total_revenue).toEqual(75.75); // 15.00 + 42.00 + 18.75
    expect(result.total_delivery_fees).toEqual(15.25); // 3.00 + 8.00 + 4.25
    expect(result.orders_by_status.delivered).toEqual(1);
    expect(result.orders_by_status.being_delivered).toEqual(1);
    expect(result.orders_by_status.being_prepared).toEqual(1);
    expect(result.orders_by_status.order_received).toEqual(0);
    expect(result.payment_methods.cod).toEqual(2);
    expect(result.payment_methods.bank_transfer).toEqual(1);
  });

  it('should handle decimal amounts correctly', async () => {
    // Create prerequisite data
    const deliveryArea = await db.insert(deliveryAreasTable)
      .values(testDeliveryArea)
      .returning()
      .execute();

    const customer = await db.insert(customersTable)
      .values({ ...testCustomer, delivery_area_id: deliveryArea[0].id })
      .returning()
      .execute();

    // Create order with precise decimal amounts
    await db.insert(ordersTable)
      .values({
        customer_id: customer[0].id,
        delivery_area_id: deliveryArea[0].id,
        total_amount: '123.45',
        delivery_fee: '6.78',
        status: 'delivered',
        payment_method: 'bank_transfer',
        payment_status: 'paid',
        created_at: new Date('2024-05-10T10:00:00Z'),
        updated_at: new Date('2024-05-10T10:00:00Z')
      })
      .execute();

    const input: GetDailySalesInput = {
      date: '2024-05-10'
    };

    const result = await getDailySales(input);

    expect(result.total_revenue).toEqual(123.45);
    expect(result.total_delivery_fees).toEqual(6.78);
    expect(typeof result.total_revenue).toBe('number');
    expect(typeof result.total_delivery_fees).toBe('number');
  });
});