import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { categoriesTable } from '../db/schema';
import { type UpdateCategoryInput } from '../schema';
import { updateCategory } from '../handlers/update_category';
import { eq } from 'drizzle-orm';

describe('updateCategory', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testCategoryId: number;

  beforeEach(async () => {
    // Create a test category for update operations
    const result = await db.insert(categoriesTable)
      .values({
        name: 'Original Category',
        description: 'Original description',
        image_url: 'http://example.com/original.jpg',
        is_active: true
      })
      .returning()
      .execute();
    
    testCategoryId = result[0].id;
  });

  it('should update category name only', async () => {
    const input: UpdateCategoryInput = {
      id: testCategoryId,
      name: 'Updated Category Name'
    };

    const result = await updateCategory(input);

    expect(result.id).toEqual(testCategoryId);
    expect(result.name).toEqual('Updated Category Name');
    expect(result.description).toEqual('Original description');
    expect(result.image_url).toEqual('http://example.com/original.jpg');
    expect(result.is_active).toEqual(true);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update multiple fields', async () => {
    const input: UpdateCategoryInput = {
      id: testCategoryId,
      name: 'New Category Name',
      description: 'New description',
      image_url: 'http://example.com/new.jpg',
      is_active: false
    };

    const result = await updateCategory(input);

    expect(result.id).toEqual(testCategoryId);
    expect(result.name).toEqual('New Category Name');
    expect(result.description).toEqual('New description');
    expect(result.image_url).toEqual('http://example.com/new.jpg');
    expect(result.is_active).toEqual(false);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update description to null', async () => {
    const input: UpdateCategoryInput = {
      id: testCategoryId,
      description: null
    };

    const result = await updateCategory(input);

    expect(result.id).toEqual(testCategoryId);
    expect(result.name).toEqual('Original Category'); // Unchanged
    expect(result.description).toBeNull();
    expect(result.image_url).toEqual('http://example.com/original.jpg'); // Unchanged
    expect(result.is_active).toEqual(true); // Unchanged
  });

  it('should update image_url to null', async () => {
    const input: UpdateCategoryInput = {
      id: testCategoryId,
      image_url: null
    };

    const result = await updateCategory(input);

    expect(result.id).toEqual(testCategoryId);
    expect(result.name).toEqual('Original Category'); // Unchanged
    expect(result.description).toEqual('Original description'); // Unchanged
    expect(result.image_url).toBeNull();
    expect(result.is_active).toEqual(true); // Unchanged
  });

  it('should update is_active status', async () => {
    const input: UpdateCategoryInput = {
      id: testCategoryId,
      is_active: false
    };

    const result = await updateCategory(input);

    expect(result.id).toEqual(testCategoryId);
    expect(result.name).toEqual('Original Category'); // Unchanged
    expect(result.description).toEqual('Original description'); // Unchanged
    expect(result.image_url).toEqual('http://example.com/original.jpg'); // Unchanged
    expect(result.is_active).toEqual(false);
  });

  it('should save updated category to database', async () => {
    const input: UpdateCategoryInput = {
      id: testCategoryId,
      name: 'Database Updated Name',
      description: 'Database updated description'
    };

    await updateCategory(input);

    // Verify changes were persisted to database
    const categories = await db.select()
      .from(categoriesTable)
      .where(eq(categoriesTable.id, testCategoryId))
      .execute();

    expect(categories).toHaveLength(1);
    expect(categories[0].name).toEqual('Database Updated Name');
    expect(categories[0].description).toEqual('Database updated description');
    expect(categories[0].image_url).toEqual('http://example.com/original.jpg'); // Unchanged
    expect(categories[0].is_active).toEqual(true); // Unchanged
  });

  it('should update the updated_at timestamp', async () => {
    const originalCategory = await db.select()
      .from(categoriesTable)
      .where(eq(categoriesTable.id, testCategoryId))
      .execute();

    const originalUpdatedAt = originalCategory[0].updated_at;

    // Wait a small amount to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 1));

    const input: UpdateCategoryInput = {
      id: testCategoryId,
      name: 'Updated Name'
    };

    const result = await updateCategory(input);

    expect(result.updated_at.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
  });

  it('should throw error for non-existent category', async () => {
    const input: UpdateCategoryInput = {
      id: 99999, // Non-existent ID
      name: 'Should not work'
    };

    await expect(updateCategory(input)).rejects.toThrow(/Category with id 99999 not found/i);
  });

  it('should handle partial updates without affecting other fields', async () => {
    // Create category with all fields set
    const fullCategory = await db.insert(categoriesTable)
      .values({
        name: 'Full Category',
        description: 'Full description',
        image_url: 'http://example.com/full.jpg',
        is_active: true
      })
      .returning()
      .execute();

    const categoryId = fullCategory[0].id;

    // Update only one field
    const input: UpdateCategoryInput = {
      id: categoryId,
      is_active: false
    };

    const result = await updateCategory(input);

    // Verify only is_active changed
    expect(result.name).toEqual('Full Category');
    expect(result.description).toEqual('Full description');
    expect(result.image_url).toEqual('http://example.com/full.jpg');
    expect(result.is_active).toEqual(false); // Only this should change
  });

  it('should handle empty update (only updating timestamp)', async () => {
    const input: UpdateCategoryInput = {
      id: testCategoryId
    };

    const result = await updateCategory(input);

    // All original values should remain the same except updated_at
    expect(result.id).toEqual(testCategoryId);
    expect(result.name).toEqual('Original Category');
    expect(result.description).toEqual('Original description');
    expect(result.image_url).toEqual('http://example.com/original.jpg');
    expect(result.is_active).toEqual(true);
    expect(result.updated_at).toBeInstanceOf(Date);
  });
});