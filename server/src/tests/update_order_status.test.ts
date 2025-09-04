import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  ordersTable, 
  customersTable, 
  deliveryAreasTable, 
  categoriesTable, 
  productsTable,
  orderItemsTable
} from '../db/schema';
import { eq } from 'drizzle-orm';
import { type UpdateOrderStatusInput } from '../schema';
import { updateOrderStatus } from '../handlers/update_order_status';

describe('updateOrderStatus', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Helper function to create test data
  async function createTestOrder() {
    // Create delivery area
    const deliveryAreaResult = await db.insert(deliveryAreasTable)
      .values({
        name: 'Test Area',
        delivery_fee: '5.00',
        is_active: true
      })
      .returning()
      .execute();

    // Create customer
    const customerResult = await db.insert(customersTable)
      .values({
        name: 'Test Customer',
        phone: '123-456-7890',
        email: 'test@example.com',
        address: '123 Test St',
        delivery_area_id: deliveryAreaResult[0].id
      })
      .returning()
      .execute();

    // Create category
    const categoryResult = await db.insert(categoriesTable)
      .values({
        name: 'Test Category',
        description: 'A test category',
        is_active: true
      })
      .returning()
      .execute();

    // Create product
    const productResult = await db.insert(productsTable)
      .values({
        category_id: categoryResult[0].id,
        name: 'Test Product',
        description: 'A test product',
        base_price: '10.99',
        is_active: true
      })
      .returning()
      .execute();

    // Create order
    const orderResult = await db.insert(ordersTable)
      .values({
        customer_id: customerResult[0].id,
        delivery_area_id: deliveryAreaResult[0].id,
        total_amount: '15.99',
        delivery_fee: '5.00',
        status: 'order_received',
        payment_method: 'cod',
        payment_status: 'pending',
        notes: 'Test order'
      })
      .returning()
      .execute();

    // Create order item
    await db.insert(orderItemsTable)
      .values({
        order_id: orderResult[0].id,
        product_id: productResult[0].id,
        quantity: 1,
        unit_price: '10.99',
        total_price: '10.99'
      })
      .execute();

    return orderResult[0];
  }

  it('should update order status successfully', async () => {
    const testOrder = await createTestOrder();
    
    const input: UpdateOrderStatusInput = {
      id: testOrder.id,
      status: 'being_prepared'
    };

    const result = await updateOrderStatus(input);

    // Verify returned data
    expect(result.id).toBe(testOrder.id);
    expect(result.status).toBe('being_prepared');
    expect(result.customer_id).toBe(testOrder.customer_id);
    expect(result.delivery_area_id).toBe(testOrder.delivery_area_id);
    expect(result.total_amount).toBe(15.99);
    expect(result.delivery_fee).toBe(5.00);
    expect(result.payment_method).toBe('cod');
    expect(result.payment_status).toBe('pending');
    expect(result.notes).toBe('Test order');
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
    
    // Verify numeric types
    expect(typeof result.total_amount).toBe('number');
    expect(typeof result.delivery_fee).toBe('number');

    // Verify updated_at is more recent than created_at
    expect(result.updated_at.getTime()).toBeGreaterThanOrEqual(result.created_at.getTime());
  });

  it('should update order status in database', async () => {
    const testOrder = await createTestOrder();
    
    const input: UpdateOrderStatusInput = {
      id: testOrder.id,
      status: 'being_delivered'
    };

    await updateOrderStatus(input);

    // Query database to verify update
    const updatedOrder = await db.select()
      .from(ordersTable)
      .where(eq(ordersTable.id, testOrder.id))
      .execute();

    expect(updatedOrder).toHaveLength(1);
    expect(updatedOrder[0].status).toBe('being_delivered');
    expect(updatedOrder[0].updated_at).toBeInstanceOf(Date);
    
    // Verify updated_at changed
    expect(updatedOrder[0].updated_at.getTime()).toBeGreaterThan(testOrder.updated_at.getTime());
  });

  it('should handle all valid order statuses', async () => {
    const testOrder = await createTestOrder();
    const validStatuses = ['order_received', 'being_prepared', 'being_delivered', 'delivered'] as const;

    for (const status of validStatuses) {
      const input: UpdateOrderStatusInput = {
        id: testOrder.id,
        status: status
      };

      const result = await updateOrderStatus(input);
      expect(result.status).toBe(status);

      // Verify in database
      const dbOrder = await db.select()
        .from(ordersTable)
        .where(eq(ordersTable.id, testOrder.id))
        .execute();
      
      expect(dbOrder[0].status).toBe(status);
    }
  });

  it('should throw error for non-existent order', async () => {
    const input: UpdateOrderStatusInput = {
      id: 99999, // Non-existent order ID
      status: 'being_prepared'
    };

    expect(updateOrderStatus(input)).rejects.toThrow(/Order with id 99999 not found/i);
  });

  it('should preserve other order fields when updating status', async () => {
    const testOrder = await createTestOrder();
    
    const input: UpdateOrderStatusInput = {
      id: testOrder.id,
      status: 'delivered'
    };

    const result = await updateOrderStatus(input);

    // Verify all other fields remain unchanged
    expect(result.customer_id).toBe(testOrder.customer_id);
    expect(result.delivery_area_id).toBe(testOrder.delivery_area_id);
    expect(result.total_amount).toBe(15.99);
    expect(result.delivery_fee).toBe(5.00);
    expect(result.payment_method).toBe(testOrder.payment_method);
    expect(result.payment_status).toBe(testOrder.payment_status);
    expect(result.notes).toBe(testOrder.notes);
    expect(result.created_at.getTime()).toBe(testOrder.created_at.getTime());
  });

  it('should handle order with null notes', async () => {
    // Create order with null notes
    const deliveryAreaResult = await db.insert(deliveryAreasTable)
      .values({
        name: 'Test Area',
        delivery_fee: '5.00',
        is_active: true
      })
      .returning()
      .execute();

    const customerResult = await db.insert(customersTable)
      .values({
        name: 'Test Customer',
        phone: '123-456-7890',
        address: '123 Test St',
        delivery_area_id: deliveryAreaResult[0].id
      })
      .returning()
      .execute();

    const orderResult = await db.insert(ordersTable)
      .values({
        customer_id: customerResult[0].id,
        delivery_area_id: deliveryAreaResult[0].id,
        total_amount: '20.00',
        delivery_fee: '5.00',
        status: 'order_received',
        payment_method: 'bank_transfer',
        payment_status: 'paid',
        notes: null
      })
      .returning()
      .execute();

    const input: UpdateOrderStatusInput = {
      id: orderResult[0].id,
      status: 'being_prepared'
    };

    const result = await updateOrderStatus(input);

    expect(result.notes).toBeNull();
    expect(result.status).toBe('being_prepared');
    expect(result.payment_method).toBe('bank_transfer');
    expect(result.payment_status).toBe('paid');
  });
});