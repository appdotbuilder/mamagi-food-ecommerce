import { db } from '../db';
import { deliveryAreasTable } from '../db/schema';
import { type CreateDeliveryAreaInput, type DeliveryArea } from '../schema';

export const createDeliveryArea = async (input: CreateDeliveryAreaInput): Promise<DeliveryArea> => {
  try {
    // Insert delivery area record
    const result = await db.insert(deliveryAreasTable)
      .values({
        name: input.name,
        delivery_fee: input.delivery_fee.toString(), // Convert number to string for numeric column
        is_active: input.is_active
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const deliveryArea = result[0];
    return {
      ...deliveryArea,
      delivery_fee: parseFloat(deliveryArea.delivery_fee) // Convert string back to number
    };
  } catch (error) {
    console.error('Delivery area creation failed:', error);
    throw error;
  }
};