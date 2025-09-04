import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { deliveryAreasTable } from '../db/schema';
import { type CreateDeliveryAreaInput } from '../schema';
import { createDeliveryArea } from '../handlers/create_delivery_area';
import { eq } from 'drizzle-orm';

// Test input with all required fields
const testInput: CreateDeliveryAreaInput = {
  name: 'Downtown Area',
  delivery_fee: 5.99,
  is_active: true
};

describe('createDeliveryArea', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a delivery area', async () => {
    const result = await createDeliveryArea(testInput);

    // Basic field validation
    expect(result.name).toEqual('Downtown Area');
    expect(result.delivery_fee).toEqual(5.99);
    expect(typeof result.delivery_fee).toEqual('number');
    expect(result.is_active).toEqual(true);
    expect(result.id).toBeDefined();
    expect(typeof result.id).toEqual('number');
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save delivery area to database', async () => {
    const result = await createDeliveryArea(testInput);

    // Query using proper drizzle syntax
    const deliveryAreas = await db.select()
      .from(deliveryAreasTable)
      .where(eq(deliveryAreasTable.id, result.id))
      .execute();

    expect(deliveryAreas).toHaveLength(1);
    expect(deliveryAreas[0].name).toEqual('Downtown Area');
    expect(parseFloat(deliveryAreas[0].delivery_fee)).toEqual(5.99);
    expect(deliveryAreas[0].is_active).toEqual(true);
    expect(deliveryAreas[0].created_at).toBeInstanceOf(Date);
  });

  it('should create delivery area with zero delivery fee', async () => {
    const freeDeliveryInput: CreateDeliveryAreaInput = {
      name: 'Free Delivery Zone',
      delivery_fee: 0,
      is_active: true
    };

    const result = await createDeliveryArea(freeDeliveryInput);

    expect(result.name).toEqual('Free Delivery Zone');
    expect(result.delivery_fee).toEqual(0);
    expect(typeof result.delivery_fee).toEqual('number');
    expect(result.is_active).toEqual(true);

    // Verify in database
    const deliveryAreas = await db.select()
      .from(deliveryAreasTable)
      .where(eq(deliveryAreasTable.id, result.id))
      .execute();

    expect(parseFloat(deliveryAreas[0].delivery_fee)).toEqual(0);
  });

  it('should create delivery area with inactive status', async () => {
    const inactiveInput: CreateDeliveryAreaInput = {
      name: 'Inactive Area',
      delivery_fee: 10.50,
      is_active: false
    };

    const result = await createDeliveryArea(inactiveInput);

    expect(result.name).toEqual('Inactive Area');
    expect(result.delivery_fee).toEqual(10.50);
    expect(result.is_active).toEqual(false);

    // Verify in database
    const deliveryAreas = await db.select()
      .from(deliveryAreasTable)
      .where(eq(deliveryAreasTable.id, result.id))
      .execute();

    expect(deliveryAreas[0].is_active).toEqual(false);
  });

  it('should handle decimal delivery fees correctly', async () => {
    const decimalInput: CreateDeliveryAreaInput = {
      name: 'Precise Fee Area',
      delivery_fee: 7.25,
      is_active: true
    };

    const result = await createDeliveryArea(decimalInput);

    expect(result.delivery_fee).toEqual(7.25);
    expect(typeof result.delivery_fee).toEqual('number');

    // Verify precision is maintained in database
    const deliveryAreas = await db.select()
      .from(deliveryAreasTable)
      .where(eq(deliveryAreasTable.id, result.id))
      .execute();

    expect(parseFloat(deliveryAreas[0].delivery_fee)).toEqual(7.25);
  });

  it('should use default is_active value when not provided', async () => {
    const inputWithDefaults = {
      name: 'Default Active Area',
      delivery_fee: 8.99
      // is_active will use Zod default of true
    };

    // Parse through Zod schema to apply defaults
    const { createDeliveryAreaInputSchema } = await import('../schema');
    const parsedInput = createDeliveryAreaInputSchema.parse(inputWithDefaults);

    const result = await createDeliveryArea(parsedInput);

    expect(result.name).toEqual('Default Active Area');
    expect(result.delivery_fee).toEqual(8.99);
    expect(result.is_active).toEqual(true); // Should use default value
  });
});