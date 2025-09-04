import { db } from '../db';
import { 
  ordersTable, 
  orderItemsTable, 
  orderItemAddonsTable,
  deliveryAreasTable,
  productsTable,
  productVariationsTable,
  addonsTable,
  customersTable
} from '../db/schema';
import { type CreateOrderInput, type Order } from '../schema';
import { eq } from 'drizzle-orm';

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  try {
    // 1. Validate that customer exists
    const customer = await db.select()
      .from(customersTable)
      .where(eq(customersTable.id, input.customer_id))
      .execute();
    
    if (customer.length === 0) {
      throw new Error(`Customer with id ${input.customer_id} not found`);
    }

    // 2. Get delivery area info and validate
    const deliveryArea = await db.select()
      .from(deliveryAreasTable)
      .where(eq(deliveryAreasTable.id, input.delivery_area_id))
      .execute();
    
    if (deliveryArea.length === 0) {
      throw new Error(`Delivery area with id ${input.delivery_area_id} not found`);
    }

    const deliveryFee = parseFloat(deliveryArea[0].delivery_fee);

    // 3. Calculate total amount for all items
    let totalAmount = 0;

    // Validate all products and variations exist, calculate item totals
    const itemsWithPrices = [];
    
    for (const item of input.items) {
      // Validate product exists
      const product = await db.select()
        .from(productsTable)
        .where(eq(productsTable.id, item.product_id))
        .execute();
      
      if (product.length === 0) {
        throw new Error(`Product with id ${item.product_id} not found`);
      }

      let basePrice = parseFloat(product[0].base_price);

      // If variation is specified, validate and adjust price
      if (item.product_variation_id) {
        const variation = await db.select()
          .from(productVariationsTable)
          .where(eq(productVariationsTable.id, item.product_variation_id))
          .execute();
        
        if (variation.length === 0) {
          throw new Error(`Product variation with id ${item.product_variation_id} not found`);
        }

        // Verify variation belongs to the product
        if (variation[0].product_id !== item.product_id) {
          throw new Error(`Product variation ${item.product_variation_id} does not belong to product ${item.product_id}`);
        }

        basePrice += parseFloat(variation[0].price_modifier);
      }

      const unitPrice = basePrice;
      const itemTotal = unitPrice * item.quantity;

      // Calculate addon costs for this item
      let addonTotal = 0;
      const addonsWithPrices = [];

      for (const addon of item.addons) {
        const addonData = await db.select()
          .from(addonsTable)
          .where(eq(addonsTable.id, addon.addon_id))
          .execute();
        
        if (addonData.length === 0) {
          throw new Error(`Addon with id ${addon.addon_id} not found`);
        }

        const addonPrice = parseFloat(addonData[0].price);
        const addonItemTotal = addonPrice * addon.quantity;
        addonTotal += addonItemTotal;

        addonsWithPrices.push({
          ...addon,
          unit_price: addonPrice,
          total_price: addonItemTotal
        });
      }

      const finalItemTotal = itemTotal + addonTotal;
      totalAmount += finalItemTotal;

      itemsWithPrices.push({
        ...item,
        unit_price: unitPrice,
        total_price: finalItemTotal,
        addons: addonsWithPrices
      });
    }

    // Add delivery fee to total
    const finalTotal = totalAmount + deliveryFee;

    // 4. Create the order
    const orderResult = await db.insert(ordersTable)
      .values({
        customer_id: input.customer_id,
        delivery_area_id: input.delivery_area_id,
        total_amount: finalTotal.toString(),
        delivery_fee: deliveryFee.toString(),
        status: 'order_received',
        payment_method: input.payment_method,
        payment_status: 'pending',
        notes: input.notes
      })
      .returning()
      .execute();

    const order = orderResult[0];

    // 5. Create order items
    for (const item of itemsWithPrices) {
      const orderItemResult = await db.insert(orderItemsTable)
        .values({
          order_id: order.id,
          product_id: item.product_id,
          product_variation_id: item.product_variation_id || null,
          quantity: item.quantity,
          unit_price: item.unit_price.toString(),
          total_price: item.total_price.toString()
        })
        .returning()
        .execute();

      const orderItem = orderItemResult[0];

      // 6. Create order item addons
      for (const addon of item.addons) {
        await db.insert(orderItemAddonsTable)
          .values({
            order_item_id: orderItem.id,
            addon_id: addon.addon_id,
            quantity: addon.quantity,
            unit_price: addon.unit_price.toString(),
            total_price: addon.total_price.toString()
          })
          .execute();
      }
    }

    // Return the order with proper numeric conversions
    return {
      ...order,
      total_amount: parseFloat(order.total_amount),
      delivery_fee: parseFloat(order.delivery_fee)
    };

  } catch (error) {
    console.error('Order creation failed:', error);
    throw error;
  }
}