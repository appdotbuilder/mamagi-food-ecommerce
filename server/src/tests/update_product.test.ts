import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { categoriesTable, productsTable } from '../db/schema';
import { type UpdateProductInput } from '../schema';
import { updateProduct } from '../handlers/update_product';
import { eq } from 'drizzle-orm';

describe('updateProduct', () => {
  let testCategoryId: number;
  let testProductId: number;
  let secondCategoryId: number;

  beforeEach(async () => {
    await createDB();

    // Create test categories
    const categoryResults = await db.insert(categoriesTable)
      .values([
        {
          name: 'Test Category',
          description: 'A category for testing',
          image_url: null,
          is_active: true
        },
        {
          name: 'Second Category',
          description: 'Another category for testing',
          image_url: null,
          is_active: true
        }
      ])
      .returning()
      .execute();

    testCategoryId = categoryResults[0].id;
    secondCategoryId = categoryResults[1].id;

    // Create test product
    const productResult = await db.insert(productsTable)
      .values({
        category_id: testCategoryId,
        name: 'Original Product',
        description: 'Original description',
        base_price: '15.99',
        image_url: 'original-image.jpg',
        is_active: true
      })
      .returning()
      .execute();

    testProductId = productResult[0].id;
  });

  afterEach(resetDB);

  it('should update all product fields', async () => {
    const updateInput: UpdateProductInput = {
      id: testProductId,
      category_id: secondCategoryId,
      name: 'Updated Product Name',
      description: 'Updated description',
      base_price: 25.99,
      image_url: 'updated-image.jpg',
      is_active: false
    };

    const result = await updateProduct(updateInput);

    expect(result.id).toEqual(testProductId);
    expect(result.category_id).toEqual(secondCategoryId);
    expect(result.name).toEqual('Updated Product Name');
    expect(result.description).toEqual('Updated description');
    expect(result.base_price).toEqual(25.99);
    expect(typeof result.base_price).toEqual('number');
    expect(result.image_url).toEqual('updated-image.jpg');
    expect(result.is_active).toEqual(false);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update only specified fields', async () => {
    const updateInput: UpdateProductInput = {
      id: testProductId,
      name: 'Partially Updated Product',
      base_price: 30.00
    };

    const result = await updateProduct(updateInput);

    // Updated fields
    expect(result.name).toEqual('Partially Updated Product');
    expect(result.base_price).toEqual(30.00);

    // Unchanged fields should retain original values
    expect(result.category_id).toEqual(testCategoryId);
    expect(result.description).toEqual('Original description');
    expect(result.image_url).toEqual('original-image.jpg');
    expect(result.is_active).toEqual(true);
  });

  it('should update product in database', async () => {
    const updateInput: UpdateProductInput = {
      id: testProductId,
      name: 'Database Updated Product',
      base_price: 40.50
    };

    await updateProduct(updateInput);

    // Verify in database
    const products = await db.select()
      .from(productsTable)
      .where(eq(productsTable.id, testProductId))
      .execute();

    expect(products).toHaveLength(1);
    expect(products[0].name).toEqual('Database Updated Product');
    expect(parseFloat(products[0].base_price)).toEqual(40.50);
  });

  it('should update description to null', async () => {
    const updateInput: UpdateProductInput = {
      id: testProductId,
      description: null
    };

    const result = await updateProduct(updateInput);

    expect(result.description).toBeNull();
  });

  it('should update image_url to null', async () => {
    const updateInput: UpdateProductInput = {
      id: testProductId,
      image_url: null
    };

    const result = await updateProduct(updateInput);

    expect(result.image_url).toBeNull();
  });

  it('should handle decimal prices correctly', async () => {
    const updateInput: UpdateProductInput = {
      id: testProductId,
      base_price: 12.34 // Test 2 decimal places (matches DB precision)
    };

    const result = await updateProduct(updateInput);

    expect(result.base_price).toEqual(12.34);
    expect(typeof result.base_price).toEqual('number');
  });

  it('should update updated_at timestamp', async () => {
    // Get original timestamp
    const originalProduct = await db.select()
      .from(productsTable)
      .where(eq(productsTable.id, testProductId))
      .execute();

    const originalUpdatedAt = originalProduct[0].updated_at;

    // Wait a brief moment to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 10));

    const updateInput: UpdateProductInput = {
      id: testProductId,
      name: 'Timestamp Test Product'
    };

    const result = await updateProduct(updateInput);

    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
  });

  it('should throw error for non-existent product', async () => {
    const updateInput: UpdateProductInput = {
      id: 99999, // Non-existent ID
      name: 'Should Fail'
    };

    await expect(updateProduct(updateInput)).rejects.toThrow(/Product with id 99999 not found/i);
  });

  it('should throw error for invalid category_id', async () => {
    const updateInput: UpdateProductInput = {
      id: testProductId,
      category_id: 99999 // Non-existent category ID
    };

    await expect(updateProduct(updateInput)).rejects.toThrow();
  });

  it('should handle zero base_price', async () => {
    const updateInput: UpdateProductInput = {
      id: testProductId,
      base_price: 0
    };

    const result = await updateProduct(updateInput);

    expect(result.base_price).toEqual(0);
    expect(typeof result.base_price).toEqual('number');
  });

  it('should preserve created_at timestamp', async () => {
    // Get original timestamps
    const originalProduct = await db.select()
      .from(productsTable)
      .where(eq(productsTable.id, testProductId))
      .execute();

    const originalCreatedAt = originalProduct[0].created_at;

    const updateInput: UpdateProductInput = {
      id: testProductId,
      name: 'Created At Preservation Test'
    };

    const result = await updateProduct(updateInput);

    expect(result.created_at.getTime()).toEqual(originalCreatedAt.getTime());
  });
});