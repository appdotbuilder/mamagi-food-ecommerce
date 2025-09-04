import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  categoriesTable,
  productsTable,
  deliveryAreasTable,
  customersTable,
  ordersTable,
  orderItemsTable,
  addonsTable,
  productVariationsTable,
  orderItemAddonsTable,
  productAddonsTable
} from '../db/schema';
import { getOrderDetails } from '../handlers/get_order_details';

describe('getOrderDetails', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should get basic order details', async () => {
    // Create test data
    const categoryResult = await db.insert(categoriesTable)
      .values({
        name: 'Test Category',
        description: 'Test category description',
        image_url: null,
        is_active: true
      })
      .returning()
      .execute();

    const productResult = await db.insert(productsTable)
      .values({
        category_id: categoryResult[0].id,
        name: 'Test Product',
        description: 'Test product description',
        base_price: '19.99',
        image_url: null,
        is_active: true
      })
      .returning()
      .execute();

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
        phone: '1234567890',
        email: 'test@example.com',
        address: '123 Test St',
        delivery_area_id: deliveryAreaResult[0].id
      })
      .returning()
      .execute();

    const orderResult = await db.insert(ordersTable)
      .values({
        customer_id: customerResult[0].id,
        delivery_area_id: deliveryAreaResult[0].id,
        total_amount: '24.99',
        delivery_fee: '5.00',
        status: 'order_received',
        payment_method: 'cod',
        payment_status: 'pending',
        notes: 'Test order notes'
      })
      .returning()
      .execute();

    await db.insert(orderItemsTable)
      .values({
        order_id: orderResult[0].id,
        product_id: productResult[0].id,
        product_variation_id: null,
        quantity: 1,
        unit_price: '19.99',
        total_price: '19.99'
      })
      .execute();

    // Test the handler
    const result = await getOrderDetails(orderResult[0].id);

    // Verify order details
    expect(result.id).toEqual(orderResult[0].id);
    expect(result.customer_id).toEqual(customerResult[0].id);
    expect(result.delivery_area_id).toEqual(deliveryAreaResult[0].id);
    expect(result.total_amount).toEqual(24.99);
    expect(result.delivery_fee).toEqual(5.00);
    expect(result.status).toEqual('order_received');
    expect(result.payment_method).toEqual('cod');
    expect(result.payment_status).toEqual('pending');
    expect(result.notes).toEqual('Test order notes');
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should handle order with product variations', async () => {
    // Create test data with variations
    const categoryResult = await db.insert(categoriesTable)
      .values({
        name: 'Pizza',
        description: 'Pizza category',
        image_url: null,
        is_active: true
      })
      .returning()
      .execute();

    const productResult = await db.insert(productsTable)
      .values({
        category_id: categoryResult[0].id,
        name: 'Margherita Pizza',
        description: 'Classic margherita',
        base_price: '15.00',
        image_url: null,
        is_active: true
      })
      .returning()
      .execute();

    const variationResult = await db.insert(productVariationsTable)
      .values({
        product_id: productResult[0].id,
        name: 'Large',
        price_modifier: '5.00',
        is_active: true
      })
      .returning()
      .execute();

    const deliveryAreaResult = await db.insert(deliveryAreasTable)
      .values({
        name: 'Downtown',
        delivery_fee: '3.50',
        is_active: true
      })
      .returning()
      .execute();

    const customerResult = await db.insert(customersTable)
      .values({
        name: 'Pizza Lover',
        phone: '5551234567',
        email: 'pizza@lover.com',
        address: '456 Pizza Ave',
        delivery_area_id: deliveryAreaResult[0].id
      })
      .returning()
      .execute();

    const orderResult = await db.insert(ordersTable)
      .values({
        customer_id: customerResult[0].id,
        delivery_area_id: deliveryAreaResult[0].id,
        total_amount: '23.50',
        delivery_fee: '3.50',
        status: 'being_prepared',
        payment_method: 'bank_transfer',
        payment_status: 'paid',
        notes: null
      })
      .returning()
      .execute();

    await db.insert(orderItemsTable)
      .values({
        order_id: orderResult[0].id,
        product_id: productResult[0].id,
        product_variation_id: variationResult[0].id,
        quantity: 1,
        unit_price: '20.00',
        total_price: '20.00'
      })
      .execute();

    const result = await getOrderDetails(orderResult[0].id);

    expect(result.id).toEqual(orderResult[0].id);
    expect(result.status).toEqual('being_prepared');
    expect(result.payment_method).toEqual('bank_transfer');
    expect(result.payment_status).toEqual('paid');
    expect(result.notes).toBeNull();
    expect(result.total_amount).toEqual(23.50);
    expect(result.delivery_fee).toEqual(3.50);
  });

  it('should handle order with addons', async () => {
    // Create test data with addons
    const categoryResult = await db.insert(categoriesTable)
      .values({
        name: 'Burgers',
        description: 'Burger category',
        image_url: null,
        is_active: true
      })
      .returning()
      .execute();

    const productResult = await db.insert(productsTable)
      .values({
        category_id: categoryResult[0].id,
        name: 'Classic Burger',
        description: 'Beef burger with lettuce and tomato',
        base_price: '12.00',
        image_url: null,
        is_active: true
      })
      .returning()
      .execute();

    const addonResult = await db.insert(addonsTable)
      .values({
        name: 'Extra Cheese',
        price: '2.00',
        is_active: true
      })
      .returning()
      .execute();

    // Link addon to product
    await db.insert(productAddonsTable)
      .values({
        product_id: productResult[0].id,
        addon_id: addonResult[0].id
      })
      .execute();

    const deliveryAreaResult = await db.insert(deliveryAreasTable)
      .values({
        name: 'Uptown',
        delivery_fee: '4.00',
        is_active: true
      })
      .returning()
      .execute();

    const customerResult = await db.insert(customersTable)
      .values({
        name: 'Burger Fan',
        phone: '5559876543',
        email: null,
        address: '789 Burger Blvd',
        delivery_area_id: deliveryAreaResult[0].id
      })
      .returning()
      .execute();

    const orderResult = await db.insert(ordersTable)
      .values({
        customer_id: customerResult[0].id,
        delivery_area_id: deliveryAreaResult[0].id,
        total_amount: '18.00',
        delivery_fee: '4.00',
        status: 'delivered',
        payment_method: 'cod',
        payment_status: 'paid',
        notes: 'Extra napkins please'
      })
      .returning()
      .execute();

    const orderItemResult = await db.insert(orderItemsTable)
      .values({
        order_id: orderResult[0].id,
        product_id: productResult[0].id,
        product_variation_id: null,
        quantity: 1,
        unit_price: '12.00',
        total_price: '12.00'
      })
      .returning()
      .execute();

    await db.insert(orderItemAddonsTable)
      .values({
        order_item_id: orderItemResult[0].id,
        addon_id: addonResult[0].id,
        quantity: 1,
        unit_price: '2.00',
        total_price: '2.00'
      })
      .execute();

    const result = await getOrderDetails(orderResult[0].id);

    expect(result.id).toEqual(orderResult[0].id);
    expect(result.status).toEqual('delivered');
    expect(result.payment_status).toEqual('paid');
    expect(result.notes).toEqual('Extra napkins please');
    expect(result.total_amount).toEqual(18.00);
    expect(result.delivery_fee).toEqual(4.00);
  });

  it('should throw error for non-existent order', async () => {
    expect(getOrderDetails(999)).rejects.toThrow(/order not found/i);
  });

  it('should handle all order statuses correctly', async () => {
    // Create minimal test data
    const categoryResult = await db.insert(categoriesTable)
      .values({
        name: 'Test Category',
        description: null,
        image_url: null,
        is_active: true
      })
      .returning()
      .execute();

    const productResult = await db.insert(productsTable)
      .values({
        category_id: categoryResult[0].id,
        name: 'Test Product',
        description: null,
        base_price: '10.00',
        image_url: null,
        is_active: true
      })
      .returning()
      .execute();

    const deliveryAreaResult = await db.insert(deliveryAreasTable)
      .values({
        name: 'Test Area',
        delivery_fee: '2.50',
        is_active: true
      })
      .returning()
      .execute();

    const customerResult = await db.insert(customersTable)
      .values({
        name: 'Test Customer',
        phone: '1111111111',
        email: null,
        address: '111 Test Ave',
        delivery_area_id: deliveryAreaResult[0].id
      })
      .returning()
      .execute();

    // Test different order statuses
    const statuses = ['order_received', 'being_prepared', 'being_delivered', 'delivered'] as const;
    
    for (const status of statuses) {
      const orderResult = await db.insert(ordersTable)
        .values({
          customer_id: customerResult[0].id,
          delivery_area_id: deliveryAreaResult[0].id,
          total_amount: '12.50',
          delivery_fee: '2.50',
          status: status,
          payment_method: 'cod',
          payment_status: 'pending',
          notes: null
        })
        .returning()
        .execute();

      await db.insert(orderItemsTable)
        .values({
          order_id: orderResult[0].id,
          product_id: productResult[0].id,
          product_variation_id: null,
          quantity: 1,
          unit_price: '10.00',
          total_price: '10.00'
        })
        .execute();

      const result = await getOrderDetails(orderResult[0].id);
      expect(result.status).toEqual(status);
    }
  });

  it('should handle all payment methods and statuses', async () => {
    // Create minimal test data
    const categoryResult = await db.insert(categoriesTable)
      .values({
        name: 'Test Category',
        description: null,
        image_url: null,
        is_active: true
      })
      .returning()
      .execute();

    const productResult = await db.insert(productsTable)
      .values({
        category_id: categoryResult[0].id,
        name: 'Test Product',
        description: null,
        base_price: '10.00',
        image_url: null,
        is_active: true
      })
      .returning()
      .execute();

    const deliveryAreaResult = await db.insert(deliveryAreasTable)
      .values({
        name: 'Test Area',
        delivery_fee: '2.50',
        is_active: true
      })
      .returning()
      .execute();

    const customerResult = await db.insert(customersTable)
      .values({
        name: 'Test Customer',
        phone: '1111111111',
        email: null,
        address: '111 Test Ave',
        delivery_area_id: deliveryAreaResult[0].id
      })
      .returning()
      .execute();

    // Test different payment methods and statuses
    const paymentMethods = ['cod', 'bank_transfer'] as const;
    const paymentStatuses = ['pending', 'paid', 'failed'] as const;
    
    for (const paymentMethod of paymentMethods) {
      for (const paymentStatus of paymentStatuses) {
        const orderResult = await db.insert(ordersTable)
          .values({
            customer_id: customerResult[0].id,
            delivery_area_id: deliveryAreaResult[0].id,
            total_amount: '12.50',
            delivery_fee: '2.50',
            status: 'order_received',
            payment_method: paymentMethod,
            payment_status: paymentStatus,
            notes: null
          })
          .returning()
          .execute();

        await db.insert(orderItemsTable)
          .values({
            order_id: orderResult[0].id,
            product_id: productResult[0].id,
            product_variation_id: null,
            quantity: 1,
            unit_price: '10.00',
            total_price: '10.00'
          })
          .execute();

        const result = await getOrderDetails(orderResult[0].id);
        expect(result.payment_method).toEqual(paymentMethod);
        expect(result.payment_status).toEqual(paymentStatus);
      }
    }
  });
});