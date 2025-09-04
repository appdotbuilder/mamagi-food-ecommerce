import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { categoriesTable, productsTable } from '../db/schema';
import { getProducts } from '../handlers/get_products';
import { eq } from 'drizzle-orm';

describe('getProducts', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no products exist', async () => {
    const result = await getProducts();
    expect(result).toEqual([]);
  });

  it('should fetch all active products', async () => {
    // Create a test category first
    const categoryResult = await db.insert(categoriesTable)
      .values({
        name: 'Test Category',
        description: 'A category for testing',
        is_active: true
      })
      .returning()
      .execute();

    const categoryId = categoryResult[0].id;

    // Create test products
    await db.insert(productsTable)
      .values([
        {
          category_id: categoryId,
          name: 'Active Product 1',
          description: 'First active product',
          base_price: '19.99',
          is_active: true
        },
        {
          category_id: categoryId,
          name: 'Active Product 2',
          description: 'Second active product',
          base_price: '29.99',
          is_active: true
        }
      ])
      .execute();

    const result = await getProducts();

    expect(result).toHaveLength(2);
    expect(result[0].name).toEqual('Active Product 1');
    expect(result[0].base_price).toEqual(19.99);
    expect(typeof result[0].base_price).toBe('number');
    expect(result[1].name).toEqual('Active Product 2');
    expect(result[1].base_price).toEqual(29.99);
    expect(typeof result[1].base_price).toBe('number');
  });

  it('should only return active products', async () => {
    // Create a test category first
    const categoryResult = await db.insert(categoriesTable)
      .values({
        name: 'Test Category',
        description: 'A category for testing',
        is_active: true
      })
      .returning()
      .execute();

    const categoryId = categoryResult[0].id;

    // Create both active and inactive products
    await db.insert(productsTable)
      .values([
        {
          category_id: categoryId,
          name: 'Active Product',
          description: 'This product is active',
          base_price: '15.99',
          is_active: true
        },
        {
          category_id: categoryId,
          name: 'Inactive Product',
          description: 'This product is inactive',
          base_price: '25.99',
          is_active: false
        }
      ])
      .execute();

    const result = await getProducts();

    expect(result).toHaveLength(1);
    expect(result[0].name).toEqual('Active Product');
    expect(result[0].is_active).toBe(true);
  });

  it('should correctly convert numeric fields', async () => {
    // Create a test category first
    const categoryResult = await db.insert(categoriesTable)
      .values({
        name: 'Test Category',
        description: 'A category for testing',
        is_active: true
      })
      .returning()
      .execute();

    const categoryId = categoryResult[0].id;

    // Create a test product with specific price
    await db.insert(productsTable)
      .values({
        category_id: categoryId,
        name: 'Price Test Product',
        description: 'Testing price conversion',
        base_price: '123.45',
        is_active: true
      })
      .execute();

    const result = await getProducts();

    expect(result).toHaveLength(1);
    expect(result[0].base_price).toEqual(123.45);
    expect(typeof result[0].base_price).toBe('number');
  });

  it('should return products with all required fields', async () => {
    // Create a test category first
    const categoryResult = await db.insert(categoriesTable)
      .values({
        name: 'Test Category',
        description: 'A category for testing',
        is_active: true
      })
      .returning()
      .execute();

    const categoryId = categoryResult[0].id;

    // Create a test product with all fields
    await db.insert(productsTable)
      .values({
        category_id: categoryId,
        name: 'Complete Product',
        description: 'Product with all fields',
        base_price: '49.99',
        image_url: 'https://example.com/product.jpg',
        is_active: true
      })
      .execute();

    const result = await getProducts();

    expect(result).toHaveLength(1);
    const product = result[0];
    
    // Verify all required fields are present
    expect(product.id).toBeDefined();
    expect(product.category_id).toEqual(categoryId);
    expect(product.name).toEqual('Complete Product');
    expect(product.description).toEqual('Product with all fields');
    expect(product.base_price).toEqual(49.99);
    expect(product.image_url).toEqual('https://example.com/product.jpg');
    expect(product.is_active).toBe(true);
    expect(product.created_at).toBeInstanceOf(Date);
    expect(product.updated_at).toBeInstanceOf(Date);
  });

  it('should handle products with null optional fields', async () => {
    // Create a test category first
    const categoryResult = await db.insert(categoriesTable)
      .values({
        name: 'Test Category',
        description: 'A category for testing',
        is_active: true
      })
      .returning()
      .execute();

    const categoryId = categoryResult[0].id;

    // Create a test product with null optional fields
    await db.insert(productsTable)
      .values({
        category_id: categoryId,
        name: 'Minimal Product',
        description: null,
        base_price: '9.99',
        image_url: null,
        is_active: true
      })
      .execute();

    const result = await getProducts();

    expect(result).toHaveLength(1);
    const product = result[0];
    
    expect(product.name).toEqual('Minimal Product');
    expect(product.description).toBeNull();
    expect(product.image_url).toBeNull();
    expect(product.base_price).toEqual(9.99);
  });

  it('should verify products are saved in database correctly', async () => {
    // Create a test category first
    const categoryResult = await db.insert(categoriesTable)
      .values({
        name: 'Test Category',
        description: 'A category for testing',
        is_active: true
      })
      .returning()
      .execute();

    const categoryId = categoryResult[0].id;

    // Create a test product
    const insertResult = await db.insert(productsTable)
      .values({
        category_id: categoryId,
        name: 'Database Test Product',
        description: 'Testing database storage',
        base_price: '77.77',
        is_active: true
      })
      .returning()
      .execute();

    // Fetch through handler
    const handlerResult = await getProducts();

    // Verify database record directly
    const dbProducts = await db.select()
      .from(productsTable)
      .where(eq(productsTable.id, insertResult[0].id))
      .execute();

    expect(handlerResult).toHaveLength(1);
    expect(dbProducts).toHaveLength(1);
    expect(handlerResult[0].id).toEqual(dbProducts[0].id);
    expect(handlerResult[0].name).toEqual(dbProducts[0].name);
    // Verify numeric conversion in handler vs raw db value
    expect(handlerResult[0].base_price).toEqual(77.77);
    expect(parseFloat(dbProducts[0].base_price)).toEqual(77.77);
  });
});