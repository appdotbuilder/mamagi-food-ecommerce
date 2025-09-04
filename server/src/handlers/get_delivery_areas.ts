import { db } from '../db';
import { deliveryAreasTable } from '../db/schema';
import { type DeliveryArea } from '../schema';
import { eq } from 'drizzle-orm';

export const getDeliveryAreas = async (): Promise<DeliveryArea[]> => {
  try {
    const results = await db.select()
      .from(deliveryAreasTable)
      .where(eq(deliveryAreasTable.is_active, true))
      .execute();

    // Convert numeric fields back to numbers
    return results.map(area => ({
      ...area,
      delivery_fee: parseFloat(area.delivery_fee)
    }));
  } catch (error) {
    console.error('Failed to fetch delivery areas:', error);
    throw error;
  }
};