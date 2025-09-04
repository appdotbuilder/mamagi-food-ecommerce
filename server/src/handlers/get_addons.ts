import { db } from '../db';
import { addonsTable } from '../db/schema';
import { type Addon } from '../schema';
import { eq } from 'drizzle-orm';

export const getAddons = async (): Promise<Addon[]> => {
  try {
    // Fetch all active addons from the database
    const results = await db.select()
      .from(addonsTable)
      .where(eq(addonsTable.is_active, true))
      .execute();

    // Convert numeric fields back to numbers before returning
    return results.map(addon => ({
      ...addon,
      price: parseFloat(addon.price) // Convert string back to number
    }));
  } catch (error) {
    console.error('Failed to fetch addons:', error);
    throw error;
  }
};