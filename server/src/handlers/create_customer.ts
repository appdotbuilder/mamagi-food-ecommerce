import { db } from '../db';
import { customersTable, deliveryAreasTable } from '../db/schema';
import { type CreateCustomerInput, type Customer } from '../schema';
import { eq } from 'drizzle-orm';

export const createCustomer = async (input: CreateCustomerInput): Promise<Customer> => {
  try {
    // Verify that the delivery area exists
    const deliveryArea = await db.select()
      .from(deliveryAreasTable)
      .where(eq(deliveryAreasTable.id, input.delivery_area_id))
      .execute();

    if (deliveryArea.length === 0) {
      throw new Error(`Delivery area with id ${input.delivery_area_id} does not exist`);
    }

    // Insert customer record
    const result = await db.insert(customersTable)
      .values({
        name: input.name,
        phone: input.phone,
        email: input.email,
        address: input.address,
        delivery_area_id: input.delivery_area_id
      })
      .returning()
      .execute();

    const customer = result[0];
    return customer;
  } catch (error) {
    console.error('Customer creation failed:', error);
    throw error;
  }
};