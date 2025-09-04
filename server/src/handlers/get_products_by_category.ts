import { db } from '../db';
import { productsTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type GetProductsByCategoryInput, type Product } from '../schema';

export const getProductsByCategory = async (input: GetProductsByCategoryInput): Promise<Product[]> => {
  try {
    // Build query conditionally based on category_id filter
    const results = input.category_id !== undefined
      ? await db.select().from(productsTable)
          .where(eq(productsTable.category_id, input.category_id))
          .execute()
      : await db.select().from(productsTable).execute();

    // Convert numeric fields back to numbers before returning
    return results.map(product => ({
      ...product,
      base_price: parseFloat(product.base_price) // Convert string back to number
    }));
  } catch (error) {
    console.error('Get products by category failed:', error);
    throw error;
  }
};