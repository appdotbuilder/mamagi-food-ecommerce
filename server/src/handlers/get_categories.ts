import { db } from '../db';
import { categoriesTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type Category } from '../schema';

export const getCategories = async (): Promise<Category[]> => {
  try {
    // Query all active categories
    const results = await db.select()
      .from(categoriesTable)
      .where(eq(categoriesTable.is_active, true))
      .execute();

    // Return results directly since no numeric conversions are needed
    return results;
  } catch (error) {
    console.error('Get categories failed:', error);
    throw error;
  }
};