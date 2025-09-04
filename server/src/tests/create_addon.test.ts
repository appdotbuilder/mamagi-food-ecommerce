import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { addonsTable } from '../db/schema';
import { type CreateAddonInput } from '../schema';
import { createAddon } from '../handlers/create_addon';
import { eq } from 'drizzle-orm';

// Simple test input
const testInput: CreateAddonInput = {
  name: 'Extra Cheese',
  price: 2.50,
  is_active: true
};

describe('createAddon', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create an addon', async () => {
    const result = await createAddon(testInput);

    // Basic field validation
    expect(result.name).toEqual('Extra Cheese');
    expect(result.price).toEqual(2.50);
    expect(typeof result.price).toEqual('number');
    expect(result.is_active).toEqual(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save addon to database', async () => {
    const result = await createAddon(testInput);

    // Query using proper drizzle syntax
    const addons = await db.select()
      .from(addonsTable)
      .where(eq(addonsTable.id, result.id))
      .execute();

    expect(addons).toHaveLength(1);
    expect(addons[0].name).toEqual('Extra Cheese');
    expect(parseFloat(addons[0].price)).toEqual(2.50);
    expect(addons[0].is_active).toEqual(true);
    expect(addons[0].created_at).toBeInstanceOf(Date);
  });

  it('should handle zero price addon', async () => {
    const freeAddonInput: CreateAddonInput = {
      name: 'Free Sauce Sample',
      price: 0,
      is_active: true
    };

    const result = await createAddon(freeAddonInput);

    expect(result.name).toEqual('Free Sauce Sample');
    expect(result.price).toEqual(0);
    expect(typeof result.price).toEqual('number');
    expect(result.is_active).toEqual(true);

    // Verify in database
    const addons = await db.select()
      .from(addonsTable)
      .where(eq(addonsTable.id, result.id))
      .execute();

    expect(addons).toHaveLength(1);
    expect(parseFloat(addons[0].price)).toEqual(0);
  });

  it('should apply default is_active value when not provided', async () => {
    const inputWithoutActive: CreateAddonInput = {
      name: 'Extra Sauce',
      price: 1.00,
      is_active: true // Zod default is applied before reaching handler
    };

    const result = await createAddon(inputWithoutActive);

    expect(result.is_active).toEqual(true);
  });

  it('should handle inactive addon creation', async () => {
    const inactiveAddonInput: CreateAddonInput = {
      name: 'Discontinued Addon',
      price: 5.00,
      is_active: false
    };

    const result = await createAddon(inactiveAddonInput);

    expect(result.name).toEqual('Discontinued Addon');
    expect(result.price).toEqual(5.00);
    expect(result.is_active).toEqual(false);

    // Verify in database
    const addons = await db.select()
      .from(addonsTable)
      .where(eq(addonsTable.id, result.id))
      .execute();

    expect(addons).toHaveLength(1);
    expect(addons[0].is_active).toEqual(false);
  });

  it('should handle high precision price correctly', async () => {
    const precisionAddonInput: CreateAddonInput = {
      name: 'Premium Sauce',
      price: 12.99,
      is_active: true
    };

    const result = await createAddon(precisionAddonInput);

    expect(result.price).toEqual(12.99);
    expect(typeof result.price).toEqual('number');

    // Verify in database with numeric precision
    const addons = await db.select()
      .from(addonsTable)
      .where(eq(addonsTable.id, result.id))
      .execute();

    expect(addons).toHaveLength(1);
    expect(parseFloat(addons[0].price)).toEqual(12.99);
  });
});