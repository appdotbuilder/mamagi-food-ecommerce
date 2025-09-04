import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { categoriesTable } from '../db/schema';
import { type CreateCategoryInput } from '../schema';
import { createCategory } from '../handlers/create_category';
import { eq } from 'drizzle-orm';

// Simple test input with all required fields
const testInput: CreateCategoryInput = {
  name: 'Test Category',
  description: 'A category for testing',
  image_url: 'https://example.com/image.jpg',
  is_active: true
};

// Test input with minimal fields (using Zod defaults)
const minimalInput: CreateCategoryInput = {
  name: 'Minimal Category',
  description: null,
  image_url: null,
  is_active: true // Zod default
};

describe('createCategory', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a category with all fields', async () => {
    const result = await createCategory(testInput);

    // Basic field validation
    expect(result.name).toEqual('Test Category');
    expect(result.description).toEqual('A category for testing');
    expect(result.image_url).toEqual('https://example.com/image.jpg');
    expect(result.is_active).toEqual(true);
    expect(result.id).toBeDefined();
    expect(typeof result.id).toEqual('number');
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a category with minimal fields', async () => {
    const result = await createCategory(minimalInput);

    expect(result.name).toEqual('Minimal Category');
    expect(result.description).toBeNull();
    expect(result.image_url).toBeNull();
    expect(result.is_active).toEqual(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save category to database', async () => {
    const result = await createCategory(testInput);

    // Query the database to verify the category was saved
    const categories = await db.select()
      .from(categoriesTable)
      .where(eq(categoriesTable.id, result.id))
      .execute();

    expect(categories).toHaveLength(1);
    expect(categories[0].name).toEqual('Test Category');
    expect(categories[0].description).toEqual('A category for testing');
    expect(categories[0].image_url).toEqual('https://example.com/image.jpg');
    expect(categories[0].is_active).toEqual(true);
    expect(categories[0].created_at).toBeInstanceOf(Date);
    expect(categories[0].updated_at).toBeInstanceOf(Date);
  });

  it('should create category with default is_active value', async () => {
    // Test input without is_active to verify Zod default is applied
    const inputWithoutIsActive = {
      name: 'Default Active Category',
      description: 'Testing default value',
      image_url: null
    } as CreateCategoryInput;

    const result = await createCategory(inputWithoutIsActive);

    expect(result.name).toEqual('Default Active Category');
    expect(result.is_active).toEqual(true); // Should use Zod default
  });

  it('should handle null values correctly', async () => {
    const nullValuesInput: CreateCategoryInput = {
      name: 'Null Values Category',
      description: null,
      image_url: null,
      is_active: false
    };

    const result = await createCategory(nullValuesInput);

    expect(result.name).toEqual('Null Values Category');
    expect(result.description).toBeNull();
    expect(result.image_url).toBeNull();
    expect(result.is_active).toEqual(false);
  });

  it('should create multiple categories with unique IDs', async () => {
    const input1: CreateCategoryInput = {
      name: 'Category 1',
      description: 'First category',
      image_url: null,
      is_active: true
    };

    const input2: CreateCategoryInput = {
      name: 'Category 2',
      description: 'Second category',
      image_url: null,
      is_active: true
    };

    const result1 = await createCategory(input1);
    const result2 = await createCategory(input2);

    expect(result1.id).not.toEqual(result2.id);
    expect(result1.name).toEqual('Category 1');
    expect(result2.name).toEqual('Category 2');

    // Verify both categories are in database
    const allCategories = await db.select()
      .from(categoriesTable)
      .execute();

    expect(allCategories).toHaveLength(2);
  });
});