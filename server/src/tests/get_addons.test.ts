import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { addonsTable } from '../db/schema';
import { getAddons } from '../handlers/get_addons';

describe('getAddons', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no addons exist', async () => {
    const result = await getAddons();
    expect(result).toEqual([]);
  });

  it('should fetch all active addons', async () => {
    // Create test addons
    await db.insert(addonsTable).values([
      {
        name: 'Extra Sauce',
        price: '2.50',
        is_active: true
      },
      {
        name: 'Extra Cheese',
        price: '3.00',
        is_active: true
      }
    ]).execute();

    const result = await getAddons();

    expect(result).toHaveLength(2);
    
    // Verify first addon
    const extraSauce = result.find(addon => addon.name === 'Extra Sauce');
    expect(extraSauce).toBeDefined();
    expect(extraSauce!.name).toBe('Extra Sauce');
    expect(extraSauce!.price).toBe(2.5);
    expect(typeof extraSauce!.price).toBe('number');
    expect(extraSauce!.is_active).toBe(true);
    expect(extraSauce!.id).toBeDefined();
    expect(extraSauce!.created_at).toBeInstanceOf(Date);

    // Verify second addon
    const extraCheese = result.find(addon => addon.name === 'Extra Cheese');
    expect(extraCheese).toBeDefined();
    expect(extraCheese!.name).toBe('Extra Cheese');
    expect(extraCheese!.price).toBe(3.0);
    expect(typeof extraCheese!.price).toBe('number');
    expect(extraCheese!.is_active).toBe(true);
  });

  it('should only return active addons', async () => {
    // Create both active and inactive addons
    await db.insert(addonsTable).values([
      {
        name: 'Active Addon',
        price: '1.50',
        is_active: true
      },
      {
        name: 'Inactive Addon',
        price: '2.00',
        is_active: false
      }
    ]).execute();

    const result = await getAddons();

    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Active Addon');
    expect(result[0].price).toBe(1.5);
    expect(result[0].is_active).toBe(true);
  });

  it('should handle zero price addons correctly', async () => {
    // Create addon with zero price (free addon)
    await db.insert(addonsTable).values({
      name: 'Free Extra',
      price: '0.00',
      is_active: true
    }).execute();

    const result = await getAddons();

    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Free Extra');
    expect(result[0].price).toBe(0);
    expect(typeof result[0].price).toBe('number');
  });

  it('should handle multiple addons with different prices', async () => {
    // Create addons with various price points
    const testAddons = [
      { name: 'Cheap Addon', price: '0.50' },
      { name: 'Medium Addon', price: '5.25' },
      { name: 'Expensive Addon', price: '15.99' }
    ];

    await db.insert(addonsTable).values(
      testAddons.map(addon => ({
        ...addon,
        is_active: true
      }))
    ).execute();

    const result = await getAddons();

    expect(result).toHaveLength(3);
    
    // Verify prices are correctly converted to numbers
    const cheapAddon = result.find(addon => addon.name === 'Cheap Addon');
    expect(cheapAddon!.price).toBe(0.5);
    
    const mediumAddon = result.find(addon => addon.name === 'Medium Addon');
    expect(mediumAddon!.price).toBe(5.25);
    
    const expensiveAddon = result.find(addon => addon.name === 'Expensive Addon');
    expect(expensiveAddon!.price).toBe(15.99);
  });

  it('should return addons ordered by creation date', async () => {
    // Create addons in sequence
    const addon1 = await db.insert(addonsTable).values({
      name: 'First Addon',
      price: '1.00',
      is_active: true
    }).returning().execute();

    // Small delay to ensure different timestamps
    await new Promise(resolve => setTimeout(resolve, 10));

    const addon2 = await db.insert(addonsTable).values({
      name: 'Second Addon',
      price: '2.00',
      is_active: true
    }).returning().execute();

    const result = await getAddons();

    expect(result).toHaveLength(2);
    // Verify they are returned in creation order
    expect(result[0].created_at.getTime()).toBeLessThanOrEqual(result[1].created_at.getTime());
  });
});