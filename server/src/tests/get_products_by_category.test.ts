import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { categoriesTable, productsTable } from '../db/schema';
import { type GetProductsByCategoryInput } from '../schema';
import { getProductsByCategory } from '../handlers/get_products_by_category';

// Test data setup
const testCategory1 = {
  name: 'Appetizers',
  description: 'Starter dishes',
  image_url: null,
  is_active: true
};

const testCategory2 = {
  name: 'Main Course',
  description: 'Main dishes',
  image_url: null,
  is_active: true
};

describe('getProductsByCategory', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let categoryId1: number;
  let categoryId2: number;

  beforeEach(async () => {
    // Create test categories
    const categories = await db.insert(categoriesTable)
      .values([testCategory1, testCategory2])
      .returning()
      .execute();
    
    categoryId1 = categories[0].id;
    categoryId2 = categories[1].id;

    // Create test products in different categories
    await db.insert(productsTable)
      .values([
        {
          category_id: categoryId1,
          name: 'Chicken Wings',
          description: 'Spicy chicken wings',
          base_price: '12.99',
          image_url: null,
          is_active: true
        },
        {
          category_id: categoryId1,
          name: 'Mozzarella Sticks',
          description: 'Crispy mozzarella sticks',
          base_price: '8.50',
          image_url: null,
          is_active: true
        },
        {
          category_id: categoryId2,
          name: 'Grilled Salmon',
          description: 'Fresh grilled salmon',
          base_price: '24.99',
          image_url: null,
          is_active: true
        },
        {
          category_id: categoryId2,
          name: 'Beef Steak',
          description: 'Premium beef steak',
          base_price: '32.50',
          image_url: null,
          is_active: false // Inactive product
        }
      ])
      .execute();
  });

  it('should return all products when no category_id is provided', async () => {
    const input: GetProductsByCategoryInput = {};
    const result = await getProductsByCategory(input);

    expect(result).toHaveLength(4);
    
    // Verify numeric conversion
    result.forEach(product => {
      expect(typeof product.base_price).toBe('number');
    });

    // Verify all products are included
    const productNames = result.map(p => p.name).sort();
    expect(productNames).toEqual(['Beef Steak', 'Chicken Wings', 'Grilled Salmon', 'Mozzarella Sticks']);
  });

  it('should return products for specific category', async () => {
    const input: GetProductsByCategoryInput = { category_id: categoryId1 };
    const result = await getProductsByCategory(input);

    expect(result).toHaveLength(2);
    
    // Verify all returned products belong to category1
    result.forEach(product => {
      expect(product.category_id).toBe(categoryId1);
    });

    // Verify specific products
    const productNames = result.map(p => p.name).sort();
    expect(productNames).toEqual(['Chicken Wings', 'Mozzarella Sticks']);

    // Verify numeric conversion and specific values
    const chickenWings = result.find(p => p.name === 'Chicken Wings');
    expect(chickenWings?.base_price).toBe(12.99);
    expect(typeof chickenWings?.base_price).toBe('number');
  });

  it('should return empty array for non-existent category', async () => {
    const input: GetProductsByCategoryInput = { category_id: 99999 };
    const result = await getProductsByCategory(input);

    expect(result).toHaveLength(0);
    expect(result).toEqual([]);
  });

  it('should include both active and inactive products', async () => {
    const input: GetProductsByCategoryInput = { category_id: categoryId2 };
    const result = await getProductsByCategory(input);

    expect(result).toHaveLength(2);
    
    // Verify both active and inactive products are returned
    const activeProduct = result.find(p => p.name === 'Grilled Salmon');
    const inactiveProduct = result.find(p => p.name === 'Beef Steak');
    
    expect(activeProduct?.is_active).toBe(true);
    expect(inactiveProduct?.is_active).toBe(false);
  });

  it('should maintain all product fields correctly', async () => {
    const input: GetProductsByCategoryInput = { category_id: categoryId1 };
    const result = await getProductsByCategory(input);

    const product = result[0];
    
    // Verify all required fields are present
    expect(product.id).toBeDefined();
    expect(product.category_id).toBe(categoryId1);
    expect(product.name).toBeDefined();
    expect(product.description).toBeDefined();
    expect(product.base_price).toBeDefined();
    expect(product.image_url).toBeDefined();
    expect(product.is_active).toBeDefined();
    expect(product.created_at).toBeInstanceOf(Date);
    expect(product.updated_at).toBeInstanceOf(Date);

    // Verify numeric field type
    expect(typeof product.base_price).toBe('number');
  });

  it('should handle category with no products', async () => {
    // Create a category with no products
    const emptyCategory = await db.insert(categoriesTable)
      .values({
        name: 'Empty Category',
        description: 'Category with no products',
        image_url: null,
        is_active: true
      })
      .returning()
      .execute();

    const input: GetProductsByCategoryInput = { category_id: emptyCategory[0].id };
    const result = await getProductsByCategory(input);

    expect(result).toHaveLength(0);
    expect(result).toEqual([]);
  });
});