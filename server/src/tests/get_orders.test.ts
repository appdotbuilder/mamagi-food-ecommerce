import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { ordersTable, customersTable, deliveryAreasTable } from '../db/schema';
import { getOrders } from '../handlers/get_orders';

describe('getOrders', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no orders exist', async () => {
    const result = await getOrders();
    expect(result).toEqual([]);
  });

  it('should fetch all orders and convert numeric fields', async () => {
    // Create prerequisite data
    const deliveryArea = await db.insert(deliveryAreasTable)
      .values({
        name: 'Test Area',
        delivery_fee: '5.00',
        is_active: true
      })
      .returning()
      .execute();

    const customer = await db.insert(customersTable)
      .values({
        name: 'Test Customer',
        phone: '1234567890',
        email: 'test@example.com',
        address: '123 Test St',
        delivery_area_id: deliveryArea[0].id
      })
      .returning()
      .execute();

    // Create test orders
    const order1 = await db.insert(ordersTable)
      .values({
        customer_id: customer[0].id,
        delivery_area_id: deliveryArea[0].id,
        total_amount: '25.99',
        delivery_fee: '5.00',
        status: 'order_received',
        payment_method: 'cod',
        payment_status: 'pending',
        notes: 'Test order 1'
      })
      .returning()
      .execute();

    const order2 = await db.insert(ordersTable)
      .values({
        customer_id: customer[0].id,
        delivery_area_id: deliveryArea[0].id,
        total_amount: '15.50',
        delivery_fee: '5.00',
        status: 'being_prepared',
        payment_method: 'bank_transfer',
        payment_status: 'paid',
        notes: null
      })
      .returning()
      .execute();

    const result = await getOrders();

    expect(result).toHaveLength(2);

    // Verify numeric conversions
    expect(typeof result[0].total_amount).toBe('number');
    expect(typeof result[0].delivery_fee).toBe('number');
    expect(typeof result[1].total_amount).toBe('number');
    expect(typeof result[1].delivery_fee).toBe('number');

    // Verify order (should be ordered by created_at desc - newest first)
    const orderIds = result.map(o => o.id);
    expect(orderIds).toEqual([order2[0].id, order1[0].id]);

    // Verify field values
    const firstOrder = result[0]; // This should be order2 (newest)
    expect(firstOrder.customer_id).toBe(customer[0].id);
    expect(firstOrder.delivery_area_id).toBe(deliveryArea[0].id);
    expect(firstOrder.total_amount).toBe(15.50);
    expect(firstOrder.delivery_fee).toBe(5.00);
    expect(firstOrder.status).toBe('being_prepared');
    expect(firstOrder.payment_method).toBe('bank_transfer');
    expect(firstOrder.payment_status).toBe('paid');
    expect(firstOrder.notes).toBe(null);
    expect(firstOrder.created_at).toBeInstanceOf(Date);
    expect(firstOrder.updated_at).toBeInstanceOf(Date);
  });

  it('should handle orders with different statuses and payment methods', async () => {
    // Create prerequisite data
    const deliveryArea = await db.insert(deliveryAreasTable)
      .values({
        name: 'Test Area',
        delivery_fee: '3.50',
        is_active: true
      })
      .returning()
      .execute();

    const customer = await db.insert(customersTable)
      .values({
        name: 'Test Customer',
        phone: '1234567890',
        email: null,
        address: '456 Test Ave',
        delivery_area_id: deliveryArea[0].id
      })
      .returning()
      .execute();

    // Create orders with different statuses
    await db.insert(ordersTable)
      .values([
        {
          customer_id: customer[0].id,
          delivery_area_id: deliveryArea[0].id,
          total_amount: '12.00',
          delivery_fee: '3.50',
          status: 'delivered',
          payment_method: 'cod',
          payment_status: 'paid',
          notes: 'Delivered order'
        },
        {
          customer_id: customer[0].id,
          delivery_area_id: deliveryArea[0].id,
          total_amount: '8.75',
          delivery_fee: '3.50',
          status: 'being_delivered',
          payment_method: 'bank_transfer',
          payment_status: 'failed',
          notes: null
        }
      ])
      .execute();

    const result = await getOrders();

    expect(result).toHaveLength(2);

    // Verify all orders are returned with correct data types
    result.forEach(order => {
      expect(typeof order.total_amount).toBe('number');
      expect(typeof order.delivery_fee).toBe('number');
      expect(order.customer_id).toBe(customer[0].id);
      expect(order.delivery_area_id).toBe(deliveryArea[0].id);
      expect(order.created_at).toBeInstanceOf(Date);
      expect(order.updated_at).toBeInstanceOf(Date);
    });

    // Verify different statuses are preserved
    const statuses = result.map(o => o.status);
    expect(statuses).toContain('delivered');
    expect(statuses).toContain('being_delivered');

    // Verify different payment methods are preserved
    const paymentMethods = result.map(o => o.payment_method);
    expect(paymentMethods).toContain('cod');
    expect(paymentMethods).toContain('bank_transfer');
  });

  it('should handle orders with decimal amounts correctly', async () => {
    // Create prerequisite data
    const deliveryArea = await db.insert(deliveryAreasTable)
      .values({
        name: 'Premium Area',
        delivery_fee: '7.25',
        is_active: true
      })
      .returning()
      .execute();

    const customer = await db.insert(customersTable)
      .values({
        name: 'Premium Customer',
        phone: '9876543210',
        email: 'premium@example.com',
        address: '789 Premium St',
        delivery_area_id: deliveryArea[0].id
      })
      .returning()
      .execute();

    // Create order with specific decimal amounts
    await db.insert(ordersTable)
      .values({
        customer_id: customer[0].id,
        delivery_area_id: deliveryArea[0].id,
        total_amount: '123.45',
        delivery_fee: '7.25',
        status: 'order_received',
        payment_method: 'cod',
        payment_status: 'pending',
        notes: 'Decimal test order'
      })
      .execute();

    const result = await getOrders();

    expect(result).toHaveLength(1);
    
    const order = result[0];
    expect(order.total_amount).toBe(123.45);
    expect(order.delivery_fee).toBe(7.25);
    expect(typeof order.total_amount).toBe('number');
    expect(typeof order.delivery_fee).toBe('number');
  });
});