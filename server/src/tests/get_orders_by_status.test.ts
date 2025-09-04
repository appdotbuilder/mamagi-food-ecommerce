import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { ordersTable, customersTable, deliveryAreasTable } from '../db/schema';
import { type GetOrdersByStatusInput } from '../schema';
import { getOrdersByStatus } from '../handlers/get_orders_by_status';

// Test data setup
const setupTestData = async () => {
  // Create delivery area first
  const deliveryAreaResult = await db.insert(deliveryAreasTable)
    .values({
      name: 'Test Area',
      delivery_fee: '5.00',
      is_active: true
    })
    .returning()
    .execute();
  const deliveryAreaId = deliveryAreaResult[0].id;

  // Create customer
  const customerResult = await db.insert(customersTable)
    .values({
      name: 'Test Customer',
      phone: '1234567890',
      email: 'test@example.com',
      address: 'Test Address',
      delivery_area_id: deliveryAreaId
    })
    .returning()
    .execute();
  const customerId = customerResult[0].id;

  // Create orders with different statuses
  const orders = [
    {
      customer_id: customerId,
      delivery_area_id: deliveryAreaId,
      total_amount: '25.99',
      delivery_fee: '5.00',
      status: 'order_received' as const,
      payment_method: 'cod' as const,
      payment_status: 'pending' as const,
      notes: 'Test order 1'
    },
    {
      customer_id: customerId,
      delivery_area_id: deliveryAreaId,
      total_amount: '35.50',
      delivery_fee: '5.00',
      status: 'being_prepared' as const,
      payment_method: 'bank_transfer' as const,
      payment_status: 'paid' as const,
      notes: 'Test order 2'
    },
    {
      customer_id: customerId,
      delivery_area_id: deliveryAreaId,
      total_amount: '18.75',
      delivery_fee: '5.00',
      status: 'delivered' as const,
      payment_method: 'cod' as const,
      payment_status: 'paid' as const,
      notes: null
    },
    {
      customer_id: customerId,
      delivery_area_id: deliveryAreaId,
      total_amount: '42.00',
      delivery_fee: '5.00',
      status: 'order_received' as const,
      payment_method: 'cod' as const,
      payment_status: 'pending' as const,
      notes: 'Another test order'
    }
  ];

  await db.insert(ordersTable).values(orders).execute();

  return { customerId, deliveryAreaId };
};

describe('getOrdersByStatus', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return all orders when no status is provided', async () => {
    await setupTestData();
    
    const input: GetOrdersByStatusInput = {};
    const result = await getOrdersByStatus(input);

    expect(result).toHaveLength(4);
    
    // Verify numeric field conversions
    result.forEach(order => {
      expect(typeof order.total_amount).toBe('number');
      expect(typeof order.delivery_fee).toBe('number');
      expect(order.delivery_fee).toBe(5.00);
    });

    // Verify all different statuses are included
    const statuses = result.map(order => order.status);
    expect(statuses).toContain('order_received');
    expect(statuses).toContain('being_prepared');
    expect(statuses).toContain('delivered');
  });

  it('should filter orders by specific status', async () => {
    await setupTestData();
    
    const input: GetOrdersByStatusInput = { status: 'order_received' };
    const result = await getOrdersByStatus(input);

    expect(result).toHaveLength(2);
    result.forEach(order => {
      expect(order.status).toBe('order_received');
      expect(typeof order.total_amount).toBe('number');
      expect(typeof order.delivery_fee).toBe('number');
    });

    // Verify the correct orders were returned
    const totalAmounts = result.map(order => order.total_amount).sort();
    expect(totalAmounts).toEqual([25.99, 42.00]);
  });

  it('should return empty array when no orders match status', async () => {
    await setupTestData();
    
    const input: GetOrdersByStatusInput = { status: 'being_delivered' };
    const result = await getOrdersByStatus(input);

    expect(result).toHaveLength(0);
  });

  it('should handle being_prepared status correctly', async () => {
    await setupTestData();
    
    const input: GetOrdersByStatusInput = { status: 'being_prepared' };
    const result = await getOrdersByStatus(input);

    expect(result).toHaveLength(1);
    expect(result[0].status).toBe('being_prepared');
    expect(result[0].total_amount).toBe(35.50);
    expect(result[0].payment_method).toBe('bank_transfer');
    expect(result[0].payment_status).toBe('paid');
  });

  it('should handle delivered status correctly', async () => {
    await setupTestData();
    
    const input: GetOrdersByStatusInput = { status: 'delivered' };
    const result = await getOrdersByStatus(input);

    expect(result).toHaveLength(1);
    expect(result[0].status).toBe('delivered');
    expect(result[0].total_amount).toBe(18.75);
    expect(result[0].notes).toBe(null);
  });

  it('should return empty array when no orders exist', async () => {
    // Don't setup any test data
    const input: GetOrdersByStatusInput = {};
    const result = await getOrdersByStatus(input);

    expect(result).toHaveLength(0);
  });

  it('should preserve all order fields correctly', async () => {
    await setupTestData();
    
    const input: GetOrdersByStatusInput = { status: 'being_prepared' };
    const result = await getOrdersByStatus(input);

    expect(result).toHaveLength(1);
    const order = result[0];
    
    // Verify all fields are present and correctly typed
    expect(order.id).toBeDefined();
    expect(typeof order.customer_id).toBe('number');
    expect(typeof order.delivery_area_id).toBe('number');
    expect(typeof order.total_amount).toBe('number');
    expect(typeof order.delivery_fee).toBe('number');
    expect(order.status).toBe('being_prepared');
    expect(order.payment_method).toBe('bank_transfer');
    expect(order.payment_status).toBe('paid');
    expect(order.notes).toBe('Test order 2');
    expect(order.created_at).toBeInstanceOf(Date);
    expect(order.updated_at).toBeInstanceOf(Date);
  });
});