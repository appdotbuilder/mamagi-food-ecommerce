import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { categoriesTable, productsTable, productVariationsTable } from '../db/schema';
import { type CreateProductVariationInput } from '../schema';
import { createProductVariation } from '../handlers/create_product_variation';
import { eq } from 'drizzle-orm';

// Test data setup
let testCategoryId: number;
let testProductId: number;

const setupTestData = async () => {
  // Create test category
  const categoryResult = await db.insert(categoriesTable)
    .values({
      name: 'Test Category',
      description: 'A category for testing',
      image_url: null,
      is_active: true
    })
    .returning()
    .execute();
  
  testCategoryId = categoryResult[0].id;

  // Create test product
  const productResult = await db.insert(productsTable)
    .values({
      category_id: testCategoryId,
      name: 'Test Product',
      description: 'A product for testing',
      base_price: '19.99',
      image_url: null,
      is_active: true
    })
    .returning()
    .execute();
  
  testProductId = productResult[0].id;
};

// Simple test input
const testInput: CreateProductVariationInput = {
  product_id: 0, // Will be set in tests
  name: 'Large',
  price_modifier: 2.50,
  is_active: true
};

describe('createProductVariation', () => {
  beforeEach(async () => {
    await createDB();
    await setupTestData();
  });

  afterEach(resetDB);

  it('should create a product variation', async () => {
    const input = { ...testInput, product_id: testProductId };
    const result = await createProductVariation(input);

    // Basic field validation
    expect(result.product_id).toEqual(testProductId);
    expect(result.name).toEqual('Large');
    expect(result.price_modifier).toEqual(2.50);
    expect(typeof result.price_modifier).toEqual('number');
    expect(result.is_active).toEqual(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save product variation to database', async () => {
    const input = { ...testInput, product_id: testProductId };
    const result = await createProductVariation(input);

    // Query using proper drizzle syntax
    const variations = await db.select()
      .from(productVariationsTable)
      .where(eq(productVariationsTable.id, result.id))
      .execute();

    expect(variations).toHaveLength(1);
    expect(variations[0].product_id).toEqual(testProductId);
    expect(variations[0].name).toEqual('Large');
    expect(parseFloat(variations[0].price_modifier)).toEqual(2.50);
    expect(variations[0].is_active).toEqual(true);
    expect(variations[0].created_at).toBeInstanceOf(Date);
  });

  it('should handle negative price modifiers', async () => {
    const input = { 
      ...testInput, 
      product_id: testProductId,
      name: 'Small',
      price_modifier: -1.50
    };
    const result = await createProductVariation(input);

    expect(result.name).toEqual('Small');
    expect(result.price_modifier).toEqual(-1.50);
    expect(typeof result.price_modifier).toEqual('number');

    // Verify in database
    const variations = await db.select()
      .from(productVariationsTable)
      .where(eq(productVariationsTable.id, result.id))
      .execute();

    expect(parseFloat(variations[0].price_modifier)).toEqual(-1.50);
  });

  it('should handle zero price modifier', async () => {
    const input = { 
      ...testInput, 
      product_id: testProductId,
      name: 'Regular',
      price_modifier: 0
    };
    const result = await createProductVariation(input);

    expect(result.name).toEqual('Regular');
    expect(result.price_modifier).toEqual(0);
    expect(typeof result.price_modifier).toEqual('number');

    // Verify in database
    const variations = await db.select()
      .from(productVariationsTable)
      .where(eq(productVariationsTable.id, result.id))
      .execute();

    expect(parseFloat(variations[0].price_modifier)).toEqual(0);
  });

  it('should create inactive variation when is_active is false', async () => {
    const input = { 
      ...testInput, 
      product_id: testProductId,
      is_active: false
    };
    const result = await createProductVariation(input);

    expect(result.is_active).toEqual(false);

    // Verify in database
    const variations = await db.select()
      .from(productVariationsTable)
      .where(eq(productVariationsTable.id, result.id))
      .execute();

    expect(variations[0].is_active).toEqual(false);
  });

  it('should throw error when product does not exist', async () => {
    const input = { ...testInput, product_id: 99999 };

    await expect(createProductVariation(input)).rejects.toThrow(/Product with ID 99999 not found/);
  });

  it('should create multiple variations for the same product', async () => {
    const smallInput = { 
      ...testInput, 
      product_id: testProductId,
      name: 'Small',
      price_modifier: -1.00
    };
    const largeInput = { 
      ...testInput, 
      product_id: testProductId,
      name: 'Large',
      price_modifier: 2.00
    };

    const small = await createProductVariation(smallInput);
    const large = await createProductVariation(largeInput);

    expect(small.product_id).toEqual(testProductId);
    expect(large.product_id).toEqual(testProductId);
    expect(small.name).toEqual('Small');
    expect(large.name).toEqual('Large');
    expect(small.price_modifier).toEqual(-1.00);
    expect(large.price_modifier).toEqual(2.00);

    // Verify both exist in database
    const variations = await db.select()
      .from(productVariationsTable)
      .where(eq(productVariationsTable.product_id, testProductId))
      .execute();

    expect(variations).toHaveLength(2);
  });
});