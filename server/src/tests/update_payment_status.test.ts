import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { ordersTable, customersTable, deliveryAreasTable } from '../db/schema';
import { type UpdatePaymentStatusInput } from '../schema';
import { updatePaymentStatus } from '../handlers/update_payment_status';
import { eq } from 'drizzle-orm';

describe('updatePaymentStatus', () => {
  let orderId: number;

  beforeEach(async () => {
    await createDB();
    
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

    // Create test order
    const order = await db.insert(ordersTable)
      .values({
        customer_id: customer[0].id,
        delivery_area_id: deliveryArea[0].id,
        total_amount: '25.50',
        delivery_fee: '5.00',
        status: 'order_received',
        payment_method: 'cod',
        payment_status: 'pending',
        notes: null
      })
      .returning()
      .execute();

    orderId = order[0].id;
  });

  afterEach(resetDB);

  it('should update payment status to paid', async () => {
    const input: UpdatePaymentStatusInput = {
      id: orderId,
      payment_status: 'paid'
    };

    const result = await updatePaymentStatus(input);

    // Verify return value
    expect(result.id).toEqual(orderId);
    expect(result.payment_status).toEqual('paid');
    expect(result.total_amount).toEqual(25.50);
    expect(result.delivery_fee).toEqual(5.00);
    expect(typeof result.total_amount).toBe('number');
    expect(typeof result.delivery_fee).toBe('number');
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update payment status to failed', async () => {
    const input: UpdatePaymentStatusInput = {
      id: orderId,
      payment_status: 'failed'
    };

    const result = await updatePaymentStatus(input);

    expect(result.id).toEqual(orderId);
    expect(result.payment_status).toEqual('failed');
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should persist payment status change in database', async () => {
    const input: UpdatePaymentStatusInput = {
      id: orderId,
      payment_status: 'paid'
    };

    await updatePaymentStatus(input);

    // Verify in database
    const orders = await db.select()
      .from(ordersTable)
      .where(eq(ordersTable.id, orderId))
      .execute();

    expect(orders).toHaveLength(1);
    expect(orders[0].payment_status).toEqual('paid');
    expect(orders[0].updated_at).toBeInstanceOf(Date);
  });

  it('should update updated_at timestamp', async () => {
    // Get original timestamp
    const originalOrder = await db.select()
      .from(ordersTable)
      .where(eq(ordersTable.id, orderId))
      .execute();

    const originalUpdatedAt = originalOrder[0].updated_at;

    // Wait a moment to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 10));

    const input: UpdatePaymentStatusInput = {
      id: orderId,
      payment_status: 'paid'
    };

    const result = await updatePaymentStatus(input);

    expect(result.updated_at.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
  });

  it('should throw error for non-existent order', async () => {
    const input: UpdatePaymentStatusInput = {
      id: 99999,
      payment_status: 'paid'
    };

    await expect(updatePaymentStatus(input))
      .rejects.toThrow(/Order with id 99999 not found/i);
  });

  it('should preserve other order fields when updating payment status', async () => {
    const input: UpdatePaymentStatusInput = {
      id: orderId,
      payment_status: 'paid'
    };

    const result = await updatePaymentStatus(input);

    // Verify other fields remain unchanged
    expect(result.status).toEqual('order_received');
    expect(result.payment_method).toEqual('cod');
    expect(result.total_amount).toEqual(25.50);
    expect(result.delivery_fee).toEqual(5.00);
    expect(result.notes).toBeNull();
  });
});