import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { deliveryAreasTable } from '../db/schema';
import { getDeliveryAreas } from '../handlers/get_delivery_areas';

describe('getDeliveryAreas', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no delivery areas exist', async () => {
    const result = await getDeliveryAreas();
    
    expect(result).toEqual([]);
  });

  it('should return only active delivery areas', async () => {
    // Create test delivery areas
    await db.insert(deliveryAreasTable).values([
      {
        name: 'Active Area 1',
        delivery_fee: '5.50',
        is_active: true
      },
      {
        name: 'Active Area 2', 
        delivery_fee: '8.00',
        is_active: true
      },
      {
        name: 'Inactive Area',
        delivery_fee: '10.00',
        is_active: false
      }
    ]).execute();

    const result = await getDeliveryAreas();

    expect(result).toHaveLength(2);
    
    // Verify only active areas are returned
    const areaNames = result.map(area => area.name);
    expect(areaNames).toContain('Active Area 1');
    expect(areaNames).toContain('Active Area 2');
    expect(areaNames).not.toContain('Inactive Area');
  });

  it('should correctly convert numeric fields to numbers', async () => {
    await db.insert(deliveryAreasTable).values({
      name: 'Test Area',
      delivery_fee: '12.75',
      is_active: true
    }).execute();

    const result = await getDeliveryAreas();

    expect(result).toHaveLength(1);
    expect(typeof result[0].delivery_fee).toBe('number');
    expect(result[0].delivery_fee).toBe(12.75);
  });

  it('should return all required fields with correct types', async () => {
    await db.insert(deliveryAreasTable).values({
      name: 'Complete Area',
      delivery_fee: '7.25',
      is_active: true
    }).execute();

    const result = await getDeliveryAreas();

    expect(result).toHaveLength(1);
    const area = result[0];
    
    expect(area.id).toBeDefined();
    expect(typeof area.id).toBe('number');
    expect(area.name).toBe('Complete Area');
    expect(typeof area.name).toBe('string');
    expect(area.delivery_fee).toBe(7.25);
    expect(typeof area.delivery_fee).toBe('number');
    expect(area.is_active).toBe(true);
    expect(typeof area.is_active).toBe('boolean');
    expect(area.created_at).toBeInstanceOf(Date);
  });

  it('should handle multiple active areas with different delivery fees', async () => {
    const testAreas = [
      { name: 'Zone A', delivery_fee: '0.00', is_active: true },
      { name: 'Zone B', delivery_fee: '15.50', is_active: true },
      { name: 'Zone C', delivery_fee: '999.99', is_active: true }
    ];

    await db.insert(deliveryAreasTable).values(testAreas).execute();

    const result = await getDeliveryAreas();

    expect(result).toHaveLength(3);
    
    // Check that all fees are correctly converted
    const fees = result.map(area => area.delivery_fee).sort();
    expect(fees).toEqual([0, 15.5, 999.99]);
    
    // Verify names are preserved
    const names = result.map(area => area.name).sort();
    expect(names).toEqual(['Zone A', 'Zone B', 'Zone C']);
  });
});