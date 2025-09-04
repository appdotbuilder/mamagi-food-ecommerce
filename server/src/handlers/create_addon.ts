import { db } from '../db';
import { addonsTable } from '../db/schema';
import { type CreateAddonInput, type Addon } from '../schema';

export const createAddon = async (input: CreateAddonInput): Promise<Addon> => {
  try {
    // Insert addon record
    const result = await db.insert(addonsTable)
      .values({
        name: input.name,
        price: input.price.toString(), // Convert number to string for numeric column
        is_active: input.is_active
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const addon = result[0];
    return {
      ...addon,
      price: parseFloat(addon.price) // Convert string back to number
    };
  } catch (error) {
    console.error('Addon creation failed:', error);
    throw error;
  }
};