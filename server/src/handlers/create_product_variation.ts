import { db } from '../db';
import { productVariationsTable, productsTable } from '../db/schema';
import { type CreateProductVariationInput, type ProductVariation } from '../schema';
import { eq } from 'drizzle-orm';

export const createProductVariation = async (input: CreateProductVariationInput): Promise<ProductVariation> => {
  try {
    // Verify the product exists
    const existingProduct = await db.select()
      .from(productsTable)
      .where(eq(productsTable.id, input.product_id))
      .execute();

    if (existingProduct.length === 0) {
      throw new Error(`Product with ID ${input.product_id} not found`);
    }

    // Insert product variation record
    const result = await db.insert(productVariationsTable)
      .values({
        product_id: input.product_id,
        name: input.name,
        price_modifier: input.price_modifier.toString(), // Convert number to string for numeric column
        is_active: input.is_active
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const productVariation = result[0];
    return {
      ...productVariation,
      price_modifier: parseFloat(productVariation.price_modifier) // Convert string back to number
    };
  } catch (error) {
    console.error('Product variation creation failed:', error);
    throw error;
  }
};