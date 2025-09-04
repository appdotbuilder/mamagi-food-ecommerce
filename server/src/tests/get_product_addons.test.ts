import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { categoriesTable, productsTable, addonsTable, productAddonsTable } from '../db/schema';
import { getProductAddons } from '../handlers/get_product_addons';

describe('getProductAddons', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return addons for a specific product', async () => {
    // Create test category
    const categoryResult = await db.insert(categoriesTable)
      .values({
        name: 'Test Category',
        description: 'Test category',
        image_url: null,
        is_active: true
      })
      .returning()
      .execute();
    const categoryId = categoryResult[0].id;

    // Create test product
    const productResult = await db.insert(productsTable)
      .values({
        category_id: categoryId,
        name: 'Test Product',
        description: 'Test product',
        base_price: '19.99',
        image_url: null,
        is_active: true
      })
      .returning()
      .execute();
    const productId = productResult[0].id;

    // Create test addons
    const addonResults = await db.insert(addonsTable)
      .values([
        {
          name: 'Extra Cheese',
          price: '2.50',
          is_active: true
        },
        {
          name: 'Extra Sauce',
          price: '1.00',
          is_active: true
        },
        {
          name: 'Inactive Addon',
          price: '3.00',
          is_active: false
        }
      ])
      .returning()
      .execute();

    // Associate addons with the product
    await db.insert(productAddonsTable)
      .values([
        {
          product_id: productId,
          addon_id: addonResults[0].id
        },
        {
          product_id: productId,
          addon_id: addonResults[1].id
        },
        {
          product_id: productId,
          addon_id: addonResults[2].id // Inactive addon - should not appear in results
        }
      ])
      .execute();

    const result = await getProductAddons(productId);

    // Should only return active addons
    expect(result).toHaveLength(2);
    
    // Check first addon
    expect(result[0].name).toBe('Extra Cheese');
    expect(result[0].price).toBe(2.50);
    expect(typeof result[0].price).toBe('number'); // Verify numeric conversion
    expect(result[0].is_active).toBe(true);
    expect(result[0].id).toBeDefined();
    expect(result[0].created_at).toBeInstanceOf(Date);

    // Check second addon
    expect(result[1].name).toBe('Extra Sauce');
    expect(result[1].price).toBe(1.00);
    expect(typeof result[1].price).toBe('number'); // Verify numeric conversion
    expect(result[1].is_active).toBe(true);
    expect(result[1].id).toBeDefined();
    expect(result[1].created_at).toBeInstanceOf(Date);
  });

  it('should return empty array for product with no addons', async () => {
    // Create test category
    const categoryResult = await db.insert(categoriesTable)
      .values({
        name: 'Test Category',
        description: 'Test category',
        image_url: null,
        is_active: true
      })
      .returning()
      .execute();
    const categoryId = categoryResult[0].id;

    // Create test product without any addons
    const productResult = await db.insert(productsTable)
      .values({
        category_id: categoryId,
        name: 'Product Without Addons',
        description: 'Test product',
        base_price: '15.00',
        image_url: null,
        is_active: true
      })
      .returning()
      .execute();
    const productId = productResult[0].id;

    const result = await getProductAddons(productId);

    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should return empty array for non-existent product', async () => {
    const nonExistentProductId = 99999;

    const result = await getProductAddons(nonExistentProductId);

    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should only return active addons', async () => {
    // Create test category
    const categoryResult = await db.insert(categoriesTable)
      .values({
        name: 'Test Category',
        description: 'Test category',
        image_url: null,
        is_active: true
      })
      .returning()
      .execute();
    const categoryId = categoryResult[0].id;

    // Create test product
    const productResult = await db.insert(productsTable)
      .values({
        category_id: categoryId,
        name: 'Test Product',
        description: 'Test product',
        base_price: '20.00',
        image_url: null,
        is_active: true
      })
      .returning()
      .execute();
    const productId = productResult[0].id;

    // Create both active and inactive addons
    const addonResults = await db.insert(addonsTable)
      .values([
        {
          name: 'Active Addon 1',
          price: '1.50',
          is_active: true
        },
        {
          name: 'Inactive Addon 1',
          price: '2.00',
          is_active: false
        },
        {
          name: 'Active Addon 2',
          price: '3.50',
          is_active: true
        },
        {
          name: 'Inactive Addon 2',
          price: '4.00',
          is_active: false
        }
      ])
      .returning()
      .execute();

    // Associate all addons with the product
    await db.insert(productAddonsTable)
      .values(addonResults.map(addon => ({
        product_id: productId,
        addon_id: addon.id
      })))
      .execute();

    const result = await getProductAddons(productId);

    // Should only return the 2 active addons
    expect(result).toHaveLength(2);
    
    // Verify all returned addons are active
    result.forEach(addon => {
      expect(addon.is_active).toBe(true);
      expect(['Active Addon 1', 'Active Addon 2']).toContain(addon.name);
    });

    // Verify inactive addons are not included
    const addonNames = result.map(addon => addon.name);
    expect(addonNames).not.toContain('Inactive Addon 1');
    expect(addonNames).not.toContain('Inactive Addon 2');
  });

  it('should handle products with multiple addons correctly', async () => {
    // Create test category
    const categoryResult = await db.insert(categoriesTable)
      .values({
        name: 'Test Category',
        description: 'Test category',
        image_url: null,
        is_active: true
      })
      .returning()
      .execute();
    const categoryId = categoryResult[0].id;

    // Create test product
    const productResult = await db.insert(productsTable)
      .values({
        category_id: categoryId,
        name: 'Pizza',
        description: 'Delicious pizza',
        base_price: '12.99',
        image_url: null,
        is_active: true
      })
      .returning()
      .execute();
    const productId = productResult[0].id;

    // Create multiple addons
    const addonResults = await db.insert(addonsTable)
      .values([
        {
          name: 'Extra Cheese',
          price: '2.50',
          is_active: true
        },
        {
          name: 'Pepperoni',
          price: '3.00',
          is_active: true
        },
        {
          name: 'Mushrooms',
          price: '2.00',
          is_active: true
        },
        {
          name: 'Bell Peppers',
          price: '1.50',
          is_active: true
        },
        {
          name: 'Extra Sauce',
          price: '1.00',
          is_active: true
        }
      ])
      .returning()
      .execute();

    // Associate all addons with the product
    await db.insert(productAddonsTable)
      .values(addonResults.map(addon => ({
        product_id: productId,
        addon_id: addon.id
      })))
      .execute();

    const result = await getProductAddons(productId);

    expect(result).toHaveLength(5);
    
    // Verify all expected addons are present
    const addonNames = result.map(addon => addon.name).sort();
    expect(addonNames).toEqual([
      'Bell Peppers',
      'Extra Cheese',
      'Extra Sauce',
      'Mushrooms',
      'Pepperoni'
    ]);

    // Verify all prices are properly converted to numbers
    result.forEach(addon => {
      expect(typeof addon.price).toBe('number');
      expect(addon.price).toBeGreaterThan(0);
    });
  });
});