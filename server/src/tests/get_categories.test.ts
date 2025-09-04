import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { categoriesTable } from '../db/schema';
import { type CreateCategoryInput } from '../schema';
import { getCategories } from '../handlers/get_categories';
import { eq } from 'drizzle-orm';

// Test data for categories
const activeCategoryInput: CreateCategoryInput = {
  name: 'Pizza',
  description: 'Delicious pizzas with various toppings',
  image_url: 'https://example.com/pizza.jpg',
  is_active: true
};

const inactiveCategoryInput: CreateCategoryInput = {
  name: 'Discontinued Items',
  description: 'Items no longer available',
  image_url: null,
  is_active: false
};

const anotherActiveCategoryInput: CreateCategoryInput = {
  name: 'Burgers',
  description: 'Juicy burgers with fresh ingredients',
  image_url: 'https://example.com/burger.jpg',
  is_active: true
};

describe('getCategories', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no categories exist', async () => {
    const result = await getCategories();
    
    expect(result).toEqual([]);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should return only active categories', async () => {
    // Create both active and inactive categories
    const activeResult = await db.insert(categoriesTable)
      .values({
        name: activeCategoryInput.name,
        description: activeCategoryInput.description,
        image_url: activeCategoryInput.image_url,
        is_active: activeCategoryInput.is_active
      })
      .returning()
      .execute();

    const inactiveResult = await db.insert(categoriesTable)
      .values({
        name: inactiveCategoryInput.name,
        description: inactiveCategoryInput.description,
        image_url: inactiveCategoryInput.image_url,
        is_active: inactiveCategoryInput.is_active
      })
      .returning()
      .execute();

    const result = await getCategories();

    // Should only return the active category
    expect(result).toHaveLength(1);
    expect(result[0].name).toEqual('Pizza');
    expect(result[0].is_active).toBe(true);
    expect(result[0].description).toEqual('Delicious pizzas with various toppings');
    expect(result[0].image_url).toEqual('https://example.com/pizza.jpg');
    expect(result[0].id).toBeDefined();
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[0].updated_at).toBeInstanceOf(Date);
  });

  it('should return multiple active categories', async () => {
    // Create multiple active categories
    await db.insert(categoriesTable)
      .values({
        name: activeCategoryInput.name,
        description: activeCategoryInput.description,
        image_url: activeCategoryInput.image_url,
        is_active: activeCategoryInput.is_active
      })
      .execute();

    await db.insert(categoriesTable)
      .values({
        name: anotherActiveCategoryInput.name,
        description: anotherActiveCategoryInput.description,
        image_url: anotherActiveCategoryInput.image_url,
        is_active: anotherActiveCategoryInput.is_active
      })
      .execute();

    // Add an inactive category that should not be returned
    await db.insert(categoriesTable)
      .values({
        name: inactiveCategoryInput.name,
        description: inactiveCategoryInput.description,
        image_url: inactiveCategoryInput.image_url,
        is_active: inactiveCategoryInput.is_active
      })
      .execute();

    const result = await getCategories();

    expect(result).toHaveLength(2);
    
    // Verify both active categories are returned
    const categoryNames = result.map(cat => cat.name);
    expect(categoryNames).toContain('Pizza');
    expect(categoryNames).toContain('Burgers');
    
    // Verify all returned categories are active
    result.forEach(category => {
      expect(category.is_active).toBe(true);
      expect(category.id).toBeDefined();
      expect(category.created_at).toBeInstanceOf(Date);
      expect(category.updated_at).toBeInstanceOf(Date);
    });
  });

  it('should handle categories with null values correctly', async () => {
    // Create category with minimal data (null description and image_url)
    const minimalCategoryInput = {
      name: 'Minimal Category',
      description: null,
      image_url: null,
      is_active: true
    };

    await db.insert(categoriesTable)
      .values(minimalCategoryInput)
      .execute();

    const result = await getCategories();

    expect(result).toHaveLength(1);
    expect(result[0].name).toEqual('Minimal Category');
    expect(result[0].description).toBeNull();
    expect(result[0].image_url).toBeNull();
    expect(result[0].is_active).toBe(true);
  });

  it('should verify database state matches handler results', async () => {
    // Create test categories
    const category1 = await db.insert(categoriesTable)
      .values({
        name: 'Test Category 1',
        description: 'Description 1',
        image_url: 'https://example.com/1.jpg',
        is_active: true
      })
      .returning()
      .execute();

    const category2 = await db.insert(categoriesTable)
      .values({
        name: 'Test Category 2',
        description: 'Description 2',
        image_url: null,
        is_active: false
      })
      .returning()
      .execute();

    // Get results from handler
    const handlerResults = await getCategories();

    // Verify against direct database query
    const dbResults = await db.select()
      .from(categoriesTable)
      .where(eq(categoriesTable.is_active, true))
      .execute();

    expect(handlerResults).toHaveLength(dbResults.length);
    expect(handlerResults).toEqual(dbResults);

    // Verify only active category is returned
    expect(handlerResults).toHaveLength(1);
    expect(handlerResults[0].id).toEqual(category1[0].id);
    expect(handlerResults[0].name).toEqual('Test Category 1');
  });
});