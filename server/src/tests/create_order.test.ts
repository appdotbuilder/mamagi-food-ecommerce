import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  categoriesTable, 
  productsTable, 
  productVariationsTable,
  addonsTable,
  deliveryAreasTable,
  customersTable,
  ordersTable,
  orderItemsTable,
  orderItemAddonsTable
} from '../db/schema';
import { type CreateOrderInput } from '../schema';
import { createOrder } from '../handlers/create_order';
import { eq } from 'drizzle-orm';

describe('createOrder', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a basic order with single item', async () => {
    // Setup test data
    const category = await db.insert(categoriesTable)
      .values({
        name: 'Pizza',
        description: 'Delicious pizzas',
        is_active: true
      })
      .returning()
      .execute();

    const product = await db.insert(productsTable)
      .values({
        category_id: category[0].id,
        name: 'Margherita Pizza',
        description: 'Classic pizza',
        base_price: '15.99',
        is_active: true
      })
      .returning()
      .execute();

    const deliveryArea = await db.insert(deliveryAreasTable)
      .values({
        name: 'Downtown',
        delivery_fee: '3.50',
        is_active: true
      })
      .returning()
      .execute();

    const customer = await db.insert(customersTable)
      .values({
        name: 'John Doe',
        phone: '123-456-7890',
        email: 'john@example.com',
        address: '123 Main St',
        delivery_area_id: deliveryArea[0].id
      })
      .returning()
      .execute();

    const orderInput: CreateOrderInput = {
      customer_id: customer[0].id,
      delivery_area_id: deliveryArea[0].id,
      payment_method: 'cod',
      notes: 'Test order',
      items: [{
        product_id: product[0].id,
        product_variation_id: null,
        quantity: 2,
        addons: []
      }]
    };

    const result = await createOrder(orderInput);

    // Verify order creation
    expect(result.id).toBeDefined();
    expect(result.customer_id).toBe(customer[0].id);
    expect(result.delivery_area_id).toBe(deliveryArea[0].id);
    expect(result.total_amount).toBe(35.48); // (15.99 * 2) + 3.50
    expect(result.delivery_fee).toBe(3.50);
    expect(result.status).toBe('order_received');
    expect(result.payment_method).toBe('cod');
    expect(result.payment_status).toBe('pending');
    expect(result.notes).toBe('Test order');
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);

    // Verify order is persisted in database
    const orders = await db.select()
      .from(ordersTable)
      .where(eq(ordersTable.id, result.id))
      .execute();

    expect(orders).toHaveLength(1);
    expect(parseFloat(orders[0].total_amount)).toBe(35.48);
  });

  it('should create order with product variation', async () => {
    // Setup test data
    const category = await db.insert(categoriesTable)
      .values({
        name: 'Pizza',
        description: 'Delicious pizzas',
        is_active: true
      })
      .returning()
      .execute();

    const product = await db.insert(productsTable)
      .values({
        category_id: category[0].id,
        name: 'Margherita Pizza',
        description: 'Classic pizza',
        base_price: '15.99',
        is_active: true
      })
      .returning()
      .execute();

    const variation = await db.insert(productVariationsTable)
      .values({
        product_id: product[0].id,
        name: 'Large',
        price_modifier: '5.00',
        is_active: true
      })
      .returning()
      .execute();

    const deliveryArea = await db.insert(deliveryAreasTable)
      .values({
        name: 'Downtown',
        delivery_fee: '3.50',
        is_active: true
      })
      .returning()
      .execute();

    const customer = await db.insert(customersTable)
      .values({
        name: 'John Doe',
        phone: '123-456-7890',
        email: 'john@example.com',
        address: '123 Main St',
        delivery_area_id: deliveryArea[0].id
      })
      .returning()
      .execute();

    const orderInput: CreateOrderInput = {
      customer_id: customer[0].id,
      delivery_area_id: deliveryArea[0].id,
      payment_method: 'bank_transfer',
      notes: null,
      items: [{
        product_id: product[0].id,
        product_variation_id: variation[0].id,
        quantity: 1,
        addons: []
      }]
    };

    const result = await createOrder(orderInput);

    // Verify total calculation with variation
    expect(result.total_amount).toBe(24.49); // (15.99 + 5.00) + 3.50
    expect(result.payment_method).toBe('bank_transfer');

    // Verify order item with variation
    const orderItems = await db.select()
      .from(orderItemsTable)
      .where(eq(orderItemsTable.order_id, result.id))
      .execute();

    expect(orderItems).toHaveLength(1);
    expect(orderItems[0].product_variation_id).toBe(variation[0].id);
    expect(parseFloat(orderItems[0].unit_price)).toBe(20.99); // 15.99 + 5.00
  });

  it('should create order with addons', async () => {
    // Setup test data
    const category = await db.insert(categoriesTable)
      .values({
        name: 'Pizza',
        description: 'Delicious pizzas',
        is_active: true
      })
      .returning()
      .execute();

    const product = await db.insert(productsTable)
      .values({
        category_id: category[0].id,
        name: 'Margherita Pizza',
        description: 'Classic pizza',
        base_price: '15.99',
        is_active: true
      })
      .returning()
      .execute();

    const addon1 = await db.insert(addonsTable)
      .values({
        name: 'Extra Cheese',
        price: '2.50',
        is_active: true
      })
      .returning()
      .execute();

    const addon2 = await db.insert(addonsTable)
      .values({
        name: 'Pepperoni',
        price: '3.00',
        is_active: true
      })
      .returning()
      .execute();

    const deliveryArea = await db.insert(deliveryAreasTable)
      .values({
        name: 'Downtown',
        delivery_fee: '3.50',
        is_active: true
      })
      .returning()
      .execute();

    const customer = await db.insert(customersTable)
      .values({
        name: 'John Doe',
        phone: '123-456-7890',
        email: 'john@example.com',
        address: '123 Main St',
        delivery_area_id: deliveryArea[0].id
      })
      .returning()
      .execute();

    const orderInput: CreateOrderInput = {
      customer_id: customer[0].id,
      delivery_area_id: deliveryArea[0].id,
      payment_method: 'cod',
      notes: 'Extra toppings please',
      items: [{
        product_id: product[0].id,
        product_variation_id: null,
        quantity: 1,
        addons: [
          { addon_id: addon1[0].id, quantity: 1 },
          { addon_id: addon2[0].id, quantity: 2 }
        ]
      }]
    };

    const result = await createOrder(orderInput);

    // Verify total calculation with addons
    // 15.99 (base) + 2.50 (cheese) + 6.00 (pepperoni x2) + 3.50 (delivery) = 27.99
    expect(result.total_amount).toBe(27.99);

    // Verify order item addons are created
    const orderItems = await db.select()
      .from(orderItemsTable)
      .where(eq(orderItemsTable.order_id, result.id))
      .execute();

    const orderItemAddons = await db.select()
      .from(orderItemAddonsTable)
      .where(eq(orderItemAddonsTable.order_item_id, orderItems[0].id))
      .execute();

    expect(orderItemAddons).toHaveLength(2);
    
    // Check addon details
    const cheeseAddon = orderItemAddons.find(a => a.addon_id === addon1[0].id);
    const pepperoniAddon = orderItemAddons.find(a => a.addon_id === addon2[0].id);
    
    expect(cheeseAddon?.quantity).toBe(1);
    expect(parseFloat(cheeseAddon!.total_price)).toBe(2.50);
    
    expect(pepperoniAddon?.quantity).toBe(2);
    expect(parseFloat(pepperoniAddon!.total_price)).toBe(6.00);
  });

  it('should create order with multiple items and complex pricing', async () => {
    // Setup test data
    const category = await db.insert(categoriesTable)
      .values({
        name: 'Pizza',
        description: 'Delicious pizzas',
        is_active: true
      })
      .returning()
      .execute();

    const product1 = await db.insert(productsTable)
      .values({
        category_id: category[0].id,
        name: 'Margherita Pizza',
        description: 'Classic pizza',
        base_price: '15.99',
        is_active: true
      })
      .returning()
      .execute();

    const product2 = await db.insert(productsTable)
      .values({
        category_id: category[0].id,
        name: 'Pepperoni Pizza',
        description: 'Spicy pizza',
        base_price: '18.99',
        is_active: true
      })
      .returning()
      .execute();

    const variation = await db.insert(productVariationsTable)
      .values({
        product_id: product2[0].id,
        name: 'Large',
        price_modifier: '4.00',
        is_active: true
      })
      .returning()
      .execute();

    const addon = await db.insert(addonsTable)
      .values({
        name: 'Extra Sauce',
        price: '1.50',
        is_active: true
      })
      .returning()
      .execute();

    const deliveryArea = await db.insert(deliveryAreasTable)
      .values({
        name: 'Uptown',
        delivery_fee: '5.00',
        is_active: true
      })
      .returning()
      .execute();

    const customer = await db.insert(customersTable)
      .values({
        name: 'Jane Smith',
        phone: '987-654-3210',
        email: null,
        address: '456 Oak Ave',
        delivery_area_id: deliveryArea[0].id
      })
      .returning()
      .execute();

    const orderInput: CreateOrderInput = {
      customer_id: customer[0].id,
      delivery_area_id: deliveryArea[0].id,
      payment_method: 'bank_transfer',
      notes: null,
      items: [
        {
          product_id: product1[0].id,
          product_variation_id: null,
          quantity: 2,
          addons: []
        },
        {
          product_id: product2[0].id,
          product_variation_id: variation[0].id,
          quantity: 1,
          addons: [
            { addon_id: addon[0].id, quantity: 1 }
          ]
        }
      ]
    };

    const result = await createOrder(orderInput);

    // Calculate expected total:
    // Item 1: 15.99 * 2 = 31.98
    // Item 2: (18.99 + 4.00) * 1 + 1.50 = 24.49
    // Delivery: 5.00
    // Total: 61.47
    expect(result.total_amount).toBe(61.47);

    // Verify multiple order items created
    const orderItems = await db.select()
      .from(orderItemsTable)
      .where(eq(orderItemsTable.order_id, result.id))
      .execute();

    expect(orderItems).toHaveLength(2);

    // Check first item (no variation, no addons)
    const item1 = orderItems.find(i => i.product_id === product1[0].id);
    expect(item1?.quantity).toBe(2);
    expect(parseFloat(item1!.unit_price)).toBe(15.99);
    expect(parseFloat(item1!.total_price)).toBe(31.98);

    // Check second item (with variation and addon)
    const item2 = orderItems.find(i => i.product_id === product2[0].id);
    expect(item2?.quantity).toBe(1);
    expect(parseFloat(item2!.unit_price)).toBe(22.99); // 18.99 + 4.00
    expect(parseFloat(item2!.total_price)).toBe(24.49); // 22.99 + 1.50
  });

  it('should throw error when customer does not exist', async () => {
    const orderInput: CreateOrderInput = {
      customer_id: 999,
      delivery_area_id: 1,
      payment_method: 'cod',
      notes: null,
      items: [{
        product_id: 1,
        product_variation_id: null,
        quantity: 1,
        addons: []
      }]
    };

    await expect(createOrder(orderInput)).rejects.toThrow(/Customer with id 999 not found/);
  });

  it('should throw error when delivery area does not exist', async () => {
    // Create customer first
    const category = await db.insert(categoriesTable)
      .values({
        name: 'Pizza',
        description: 'Delicious pizzas',
        is_active: true
      })
      .returning()
      .execute();

    const deliveryArea = await db.insert(deliveryAreasTable)
      .values({
        name: 'Downtown',
        delivery_fee: '3.50',
        is_active: true
      })
      .returning()
      .execute();

    const customer = await db.insert(customersTable)
      .values({
        name: 'John Doe',
        phone: '123-456-7890',
        email: 'john@example.com',
        address: '123 Main St',
        delivery_area_id: deliveryArea[0].id
      })
      .returning()
      .execute();

    const orderInput: CreateOrderInput = {
      customer_id: customer[0].id,
      delivery_area_id: 999,
      payment_method: 'cod',
      notes: null,
      items: [{
        product_id: 1,
        product_variation_id: null,
        quantity: 1,
        addons: []
      }]
    };

    await expect(createOrder(orderInput)).rejects.toThrow(/Delivery area with id 999 not found/);
  });

  it('should throw error when product does not exist', async () => {
    // Setup minimal data
    const deliveryArea = await db.insert(deliveryAreasTable)
      .values({
        name: 'Downtown',
        delivery_fee: '3.50',
        is_active: true
      })
      .returning()
      .execute();

    const customer = await db.insert(customersTable)
      .values({
        name: 'John Doe',
        phone: '123-456-7890',
        email: 'john@example.com',
        address: '123 Main St',
        delivery_area_id: deliveryArea[0].id
      })
      .returning()
      .execute();

    const orderInput: CreateOrderInput = {
      customer_id: customer[0].id,
      delivery_area_id: deliveryArea[0].id,
      payment_method: 'cod',
      notes: null,
      items: [{
        product_id: 999,
        product_variation_id: null,
        quantity: 1,
        addons: []
      }]
    };

    await expect(createOrder(orderInput)).rejects.toThrow(/Product with id 999 not found/);
  });

  it('should throw error when product variation does not exist', async () => {
    // Setup test data
    const category = await db.insert(categoriesTable)
      .values({
        name: 'Pizza',
        description: 'Delicious pizzas',
        is_active: true
      })
      .returning()
      .execute();

    const product = await db.insert(productsTable)
      .values({
        category_id: category[0].id,
        name: 'Margherita Pizza',
        description: 'Classic pizza',
        base_price: '15.99',
        is_active: true
      })
      .returning()
      .execute();

    const deliveryArea = await db.insert(deliveryAreasTable)
      .values({
        name: 'Downtown',
        delivery_fee: '3.50',
        is_active: true
      })
      .returning()
      .execute();

    const customer = await db.insert(customersTable)
      .values({
        name: 'John Doe',
        phone: '123-456-7890',
        email: 'john@example.com',
        address: '123 Main St',
        delivery_area_id: deliveryArea[0].id
      })
      .returning()
      .execute();

    const orderInput: CreateOrderInput = {
      customer_id: customer[0].id,
      delivery_area_id: deliveryArea[0].id,
      payment_method: 'cod',
      notes: null,
      items: [{
        product_id: product[0].id,
        product_variation_id: 999,
        quantity: 1,
        addons: []
      }]
    };

    await expect(createOrder(orderInput)).rejects.toThrow(/Product variation with id 999 not found/);
  });

  it('should throw error when addon does not exist', async () => {
    // Setup test data
    const category = await db.insert(categoriesTable)
      .values({
        name: 'Pizza',
        description: 'Delicious pizzas',
        is_active: true
      })
      .returning()
      .execute();

    const product = await db.insert(productsTable)
      .values({
        category_id: category[0].id,
        name: 'Margherita Pizza',
        description: 'Classic pizza',
        base_price: '15.99',
        is_active: true
      })
      .returning()
      .execute();

    const deliveryArea = await db.insert(deliveryAreasTable)
      .values({
        name: 'Downtown',
        delivery_fee: '3.50',
        is_active: true
      })
      .returning()
      .execute();

    const customer = await db.insert(customersTable)
      .values({
        name: 'John Doe',
        phone: '123-456-7890',
        email: 'john@example.com',
        address: '123 Main St',
        delivery_area_id: deliveryArea[0].id
      })
      .returning()
      .execute();

    const orderInput: CreateOrderInput = {
      customer_id: customer[0].id,
      delivery_area_id: deliveryArea[0].id,
      payment_method: 'cod',
      notes: null,
      items: [{
        product_id: product[0].id,
        product_variation_id: null,
        quantity: 1,
        addons: [
          { addon_id: 999, quantity: 1 }
        ]
      }]
    };

    await expect(createOrder(orderInput)).rejects.toThrow(/Addon with id 999 not found/);
  });

  it('should throw error when variation does not belong to product', async () => {
    // Setup test data
    const category = await db.insert(categoriesTable)
      .values({
        name: 'Pizza',
        description: 'Delicious pizzas',
        is_active: true
      })
      .returning()
      .execute();

    const product1 = await db.insert(productsTable)
      .values({
        category_id: category[0].id,
        name: 'Margherita Pizza',
        description: 'Classic pizza',
        base_price: '15.99',
        is_active: true
      })
      .returning()
      .execute();

    const product2 = await db.insert(productsTable)
      .values({
        category_id: category[0].id,
        name: 'Pepperoni Pizza',
        description: 'Spicy pizza',
        base_price: '18.99',
        is_active: true
      })
      .returning()
      .execute();

    const variation = await db.insert(productVariationsTable)
      .values({
        product_id: product2[0].id, // Belongs to product2
        name: 'Large',
        price_modifier: '5.00',
        is_active: true
      })
      .returning()
      .execute();

    const deliveryArea = await db.insert(deliveryAreasTable)
      .values({
        name: 'Downtown',
        delivery_fee: '3.50',
        is_active: true
      })
      .returning()
      .execute();

    const customer = await db.insert(customersTable)
      .values({
        name: 'John Doe',
        phone: '123-456-7890',
        email: 'john@example.com',
        address: '123 Main St',
        delivery_area_id: deliveryArea[0].id
      })
      .returning()
      .execute();

    const orderInput: CreateOrderInput = {
      customer_id: customer[0].id,
      delivery_area_id: deliveryArea[0].id,
      payment_method: 'cod',
      notes: null,
      items: [{
        product_id: product1[0].id, // Using product1 but variation belongs to product2
        product_variation_id: variation[0].id,
        quantity: 1,
        addons: []
      }]
    };

    await expect(createOrder(orderInput)).rejects.toThrow(/does not belong to product/);
  });
});