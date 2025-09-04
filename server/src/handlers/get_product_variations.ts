import { db } from '../db';
import { productVariationsTable } from '../db/schema';
import { type ProductVariation } from '../schema';
import { eq } from 'drizzle-orm';

export const getProductVariations = async (productId: number): Promise<ProductVariation[]> => {
  try {
    const results = await db.select()
      .from(productVariationsTable)
      .where(eq(productVariationsTable.product_id, productId))
      .execute();

    // Convert numeric fields back to numbers
    return results.map(variation => ({
      ...variation,
      price_modifier: parseFloat(variation.price_modifier)
    }));
  } catch (error) {
    console.error('Failed to get product variations:', error);
    throw error;
  }
};