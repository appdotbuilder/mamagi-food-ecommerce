import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { customersTable, deliveryAreasTable } from '../db/schema';
import { type CreateCustomerInput } from '../schema';
import { createCustomer } from '../handlers/create_customer';
import { eq } from 'drizzle-orm';

describe('createCustomer', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Create test delivery area before each test
  let testDeliveryAreaId: number;

  beforeEach(async () => {
    const deliveryAreaResult = await db.insert(deliveryAreasTable)
      .values({
        name: 'Test Area',
        delivery_fee: '5.00',
        is_active: true
      })
      .returning()
      .execute();
    
    testDeliveryAreaId = deliveryAreaResult[0].id;
  });

  const testInput: CreateCustomerInput = {
    name: 'John Doe',
    phone: '+1234567890',
    email: 'john.doe@example.com',
    address: '123 Main Street, Test City',
    delivery_area_id: 0 // Will be set in beforeEach
  };

  it('should create a customer with all fields', async () => {
    const input = { ...testInput, delivery_area_id: testDeliveryAreaId };
    const result = await createCustomer(input);

    expect(result.name).toEqual('John Doe');
    expect(result.phone).toEqual('+1234567890');
    expect(result.email).toEqual('john.doe@example.com');
    expect(result.address).toEqual('123 Main Street, Test City');
    expect(result.delivery_area_id).toEqual(testDeliveryAreaId);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should create a customer with null email', async () => {
    const input = { 
      ...testInput, 
      email: null,
      delivery_area_id: testDeliveryAreaId 
    };
    const result = await createCustomer(input);

    expect(result.name).toEqual('John Doe');
    expect(result.phone).toEqual('+1234567890');
    expect(result.email).toBeNull();
    expect(result.address).toEqual('123 Main Street, Test City');
    expect(result.delivery_area_id).toEqual(testDeliveryAreaId);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save customer to database', async () => {
    const input = { ...testInput, delivery_area_id: testDeliveryAreaId };
    const result = await createCustomer(input);

    const customers = await db.select()
      .from(customersTable)
      .where(eq(customersTable.id, result.id))
      .execute();

    expect(customers).toHaveLength(1);
    expect(customers[0].name).toEqual('John Doe');
    expect(customers[0].phone).toEqual('+1234567890');
    expect(customers[0].email).toEqual('john.doe@example.com');
    expect(customers[0].address).toEqual('123 Main Street, Test City');
    expect(customers[0].delivery_area_id).toEqual(testDeliveryAreaId);
    expect(customers[0].created_at).toBeInstanceOf(Date);
  });

  it('should throw error when delivery area does not exist', async () => {
    const input = { ...testInput, delivery_area_id: 99999 };

    await expect(createCustomer(input)).rejects.toThrow(/delivery area.*does not exist/i);
  });

  it('should create customers with different phone formats', async () => {
    const phoneFormats = [
      '1234567890',
      '+1-234-567-8900',
      '(123) 456-7890',
      '+44 20 7946 0958'
    ];

    for (let i = 0; i < phoneFormats.length; i++) {
      const input = {
        name: `Customer ${i + 1}`,
        phone: phoneFormats[i],
        email: `customer${i + 1}@example.com`,
        address: `Address ${i + 1}`,
        delivery_area_id: testDeliveryAreaId
      };

      const result = await createCustomer(input);
      expect(result.phone).toEqual(phoneFormats[i]);
      expect(result.name).toEqual(`Customer ${i + 1}`);
    }
  });

  it('should create multiple customers in the same delivery area', async () => {
    const customers = [
      {
        name: 'Alice Smith',
        phone: '1111111111',
        email: 'alice@example.com',
        address: '111 First St',
        delivery_area_id: testDeliveryAreaId
      },
      {
        name: 'Bob Johnson',
        phone: '2222222222',
        email: 'bob@example.com',
        address: '222 Second St',
        delivery_area_id: testDeliveryAreaId
      }
    ];

    const results = [];
    for (const customer of customers) {
      const result = await createCustomer(customer);
      results.push(result);
    }

    expect(results).toHaveLength(2);
    expect(results[0].name).toEqual('Alice Smith');
    expect(results[1].name).toEqual('Bob Johnson');
    expect(results[0].delivery_area_id).toEqual(testDeliveryAreaId);
    expect(results[1].delivery_area_id).toEqual(testDeliveryAreaId);

    // Verify both are saved to database
    const savedCustomers = await db.select()
      .from(customersTable)
      .execute();

    expect(savedCustomers.length).toBeGreaterThanOrEqual(2);
  });

  it('should handle long addresses correctly', async () => {
    const longAddress = 'A'.repeat(500);
    const input = {
      ...testInput,
      address: longAddress,
      delivery_area_id: testDeliveryAreaId
    };

    const result = await createCustomer(input);
    expect(result.address).toEqual(longAddress);

    // Verify it's saved correctly in database
    const savedCustomer = await db.select()
      .from(customersTable)
      .where(eq(customersTable.id, result.id))
      .execute();

    expect(savedCustomer[0].address).toEqual(longAddress);
  });
});