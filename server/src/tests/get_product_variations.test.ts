import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { categoriesTable, productsTable, productVariationsTable } from '../db/schema';
import { getProductVariations } from '../handlers/get_product_variations';

describe('getProductVariations', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array for product with no variations', async () => {
    // Create category and product first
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
        base_price: '19.99',
        image_url: null,
        is_active: true
      })
      .returning()
      .execute();

    const result = await getProductVariations(productResult[0].id);

    expect(result).toEqual([]);
  });

  it('should return all variations for a product', async () => {
    // Create category and product first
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
        name: 'Pizza',
        description: 'Delicious pizza',
        base_price: '15.00',
        image_url: null,
        is_active: true
      })
      .returning()
      .execute();

    // Create variations
    await db.insert(productVariationsTable)
      .values([
        {
          product_id: productResult[0].id,
          name: 'Small',
          price_modifier: '-2.00',
          is_active: true
        },
        {
          product_id: productResult[0].id,
          name: 'Large',
          price_modifier: '5.00',
          is_active: true
        },
        {
          product_id: productResult[0].id,
          name: 'Extra Large',
          price_modifier: '8.50',
          is_active: false
        }
      ])
      .execute();

    const result = await getProductVariations(productResult[0].id);

    expect(result).toHaveLength(3);
    
    // Check that numeric conversion is working
    expect(result[0].price_modifier).toEqual(-2.00);
    expect(typeof result[0].price_modifier).toBe('number');
    expect(result[1].price_modifier).toEqual(5.00);
    expect(typeof result[1].price_modifier).toBe('number');
    expect(result[2].price_modifier).toEqual(8.50);
    expect(typeof result[2].price_modifier).toBe('number');

    // Check other fields
    expect(result[0].name).toEqual('Small');
    expect(result[0].is_active).toBe(true);
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[0].id).toBeDefined();
    expect(result[0].product_id).toEqual(productResult[0].id);

    expect(result[1].name).toEqual('Large');
    expect(result[1].is_active).toBe(true);

    expect(result[2].name).toEqual('Extra Large');
    expect(result[2].is_active).toBe(false);
  });

  it('should only return variations for the specified product', async () => {
    // Create category
    const categoryResult = await db.insert(categoriesTable)
      .values({
        name: 'Test Category',
        description: null,
        image_url: null,
        is_active: true
      })
      .returning()
      .execute();

    // Create two products
    const productsResult = await db.insert(productsTable)
      .values([
        {
          category_id: categoryResult[0].id,
          name: 'Pizza',
          description: null,
          base_price: '15.00',
          image_url: null,
          is_active: true
        },
        {
          category_id: categoryResult[0].id,
          name: 'Burger',
          description: null,
          base_price: '10.00',
          image_url: null,
          is_active: true
        }
      ])
      .returning()
      .execute();

    const pizzaId = productsResult[0].id;
    const burgerId = productsResult[1].id;

    // Create variations for both products
    await db.insert(productVariationsTable)
      .values([
        {
          product_id: pizzaId,
          name: 'Small Pizza',
          price_modifier: '-2.00',
          is_active: true
        },
        {
          product_id: pizzaId,
          name: 'Large Pizza',
          price_modifier: '5.00',
          is_active: true
        },
        {
          product_id: burgerId,
          name: 'Double Burger',
          price_modifier: '3.00',
          is_active: true
        }
      ])
      .execute();

    const pizzaVariations = await getProductVariations(pizzaId);
    const burgerVariations = await getProductVariations(burgerId);

    // Pizza should have 2 variations
    expect(pizzaVariations).toHaveLength(2);
    expect(pizzaVariations[0].name).toEqual('Small Pizza');
    expect(pizzaVariations[1].name).toEqual('Large Pizza');
    pizzaVariations.forEach(variation => {
      expect(variation.product_id).toEqual(pizzaId);
    });

    // Burger should have 1 variation
    expect(burgerVariations).toHaveLength(1);
    expect(burgerVariations[0].name).toEqual('Double Burger');
    expect(burgerVariations[0].product_id).toEqual(burgerId);
  });

  it('should return empty array for non-existent product', async () => {
    const result = await getProductVariations(999);
    expect(result).toEqual([]);
  });
});