import { db } from '../db';
import { addonsTable, productAddonsTable } from '../db/schema';
import { type Addon } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function getProductAddons(productId: number): Promise<Addon[]> {
  try {
    // Query addons that are associated with the specific product
    // Join product_addons table with addons table to get addon details
    const results = await db
      .select({
        id: addonsTable.id,
        name: addonsTable.name,
        price: addonsTable.price,
        is_active: addonsTable.is_active,
        created_at: addonsTable.created_at
      })
      .from(addonsTable)
      .innerJoin(productAddonsTable, eq(addonsTable.id, productAddonsTable.addon_id))
      .where(
        and(
          eq(productAddonsTable.product_id, productId),
          eq(addonsTable.is_active, true)
        )
      )
      .execute();

    // Convert numeric price fields from string to number
    return results.map(addon => ({
      ...addon,
      price: parseFloat(addon.price) // Convert string to number for numeric columns
    }));
  } catch (error) {
    console.error('Failed to fetch product addons:', error);
    throw error;
  }
}