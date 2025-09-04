import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { productsTable, categoriesTable } from '../db/schema';
import { type CreateProductInput, type CreateCategoryInput } from '../schema';
import { createProduct } from '../handlers/create_product';
import { eq } from 'drizzle-orm';

// Test category for foreign key
const testCategory: CreateCategoryInput = {
  name: 'Test Category',
  description: 'A test category',
  image_url: 'https://example.com/image.jpg',
  is_active: true
};

// Test input
const testInput: CreateProductInput = {
  category_id: 1, // Will be set after creating category
  name: 'Test Product',
  description: 'A product for testing',
  base_price: 19.99,
  image_url: 'https://example.com/product.jpg',
  is_active: true
};

describe('createProduct', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a product with all fields', async () => {
    // Create prerequisite category
    const categoryResult = await db.insert(categoriesTable)
      .values({
        name: testCategory.name,
        description: testCategory.description,
        image_url: testCategory.image_url,
        is_active: testCategory.is_active
      })
      .returning()
      .execute();

    // Update input with actual category ID
    const inputWithValidCategory = {
      ...testInput,
      category_id: categoryResult[0].id
    };

    const result = await createProduct(inputWithValidCategory);

    // Basic field validation
    expect(result.name).toEqual('Test Product');
    expect(result.description).toEqual(testInput.description);
    expect(result.base_price).toEqual(19.99);
    expect(typeof result.base_price).toBe('number');
    expect(result.image_url).toEqual(testInput.image_url);
    expect(result.is_active).toBe(true);
    expect(result.category_id).toEqual(categoryResult[0].id);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save product to database', async () => {
    // Create prerequisite category
    const categoryResult = await db.insert(categoriesTable)
      .values({
        name: testCategory.name,
        description: testCategory.description,
        image_url: testCategory.image_url,
        is_active: testCategory.is_active
      })
      .returning()
      .execute();

    const inputWithValidCategory = {
      ...testInput,
      category_id: categoryResult[0].id
    };

    const result = await createProduct(inputWithValidCategory);

    // Query using proper drizzle syntax
    const products = await db.select()
      .from(productsTable)
      .where(eq(productsTable.id, result.id))
      .execute();

    expect(products).toHaveLength(1);
    expect(products[0].name).toEqual('Test Product');
    expect(products[0].description).toEqual(testInput.description);
    expect(parseFloat(products[0].base_price)).toEqual(19.99);
    expect(products[0].category_id).toEqual(categoryResult[0].id);
    expect(products[0].created_at).toBeInstanceOf(Date);
    expect(products[0].updated_at).toBeInstanceOf(Date);
  });

  it('should create product with nullable fields', async () => {
    // Create prerequisite category
    const categoryResult = await db.insert(categoriesTable)
      .values({
        name: testCategory.name,
        description: testCategory.description,
        image_url: testCategory.image_url,
        is_active: testCategory.is_active
      })
      .returning()
      .execute();

    const minimalInput: CreateProductInput = {
      category_id: categoryResult[0].id,
      name: 'Minimal Product',
      description: null,
      base_price: 10.50,
      image_url: null,
      is_active: true
    };

    const result = await createProduct(minimalInput);

    expect(result.name).toEqual('Minimal Product');
    expect(result.description).toBeNull();
    expect(result.base_price).toEqual(10.50);
    expect(result.image_url).toBeNull();
    expect(result.is_active).toBe(true);
    expect(result.id).toBeDefined();
  });

  it('should apply default is_active value', async () => {
    // Create prerequisite category
    const categoryResult = await db.insert(categoriesTable)
      .values({
        name: testCategory.name,
        description: testCategory.description,
        image_url: testCategory.image_url,
        is_active: testCategory.is_active
      })
      .returning()
      .execute();

    // Input with all fields including is_active from Zod default
    const inputWithDefaults: CreateProductInput = {
      category_id: categoryResult[0].id,
      name: 'Product with defaults',
      description: null,
      base_price: 15.99,
      image_url: null,
      is_active: true // Zod default applied
    };

    const result = await createProduct(inputWithDefaults);

    expect(result.is_active).toBe(true);
  });

  it('should handle foreign key constraint violation', async () => {
    const invalidInput: CreateProductInput = {
      category_id: 999, // Non-existent category
      name: 'Invalid Product',
      description: 'This should fail',
      base_price: 25.99,
      image_url: null,
      is_active: true
    };

    await expect(createProduct(invalidInput)).rejects.toThrow(/violates foreign key constraint|foreign key/i);
  });

  it('should handle decimal prices correctly', async () => {
    // Create prerequisite category
    const categoryResult = await db.insert(categoriesTable)
      .values({
        name: testCategory.name,
        description: testCategory.description,
        image_url: testCategory.image_url,
        is_active: testCategory.is_active
      })
      .returning()
      .execute();

    const decimalInput: CreateProductInput = {
      category_id: categoryResult[0].id,
      name: 'Decimal Price Product',
      description: 'Testing decimal precision',
      base_price: 123.45,
      image_url: null,
      is_active: true
    };

    const result = await createProduct(decimalInput);

    expect(result.base_price).toEqual(123.45);
    expect(typeof result.base_price).toBe('number');

    // Verify in database
    const products = await db.select()
      .from(productsTable)
      .where(eq(productsTable.id, result.id))
      .execute();

    expect(parseFloat(products[0].base_price)).toEqual(123.45);
  });
});