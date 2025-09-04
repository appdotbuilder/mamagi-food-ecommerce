import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Import schemas
import {
  createCategoryInputSchema,
  updateCategoryInputSchema,
  createProductInputSchema,
  updateProductInputSchema,
  createProductVariationInputSchema,
  createAddonInputSchema,
  createDeliveryAreaInputSchema,
  createCustomerInputSchema,
  createOrderInputSchema,
  updateOrderStatusInputSchema,
  updatePaymentStatusInputSchema,
  getOrdersByStatusInputSchema,
  getDailySalesInputSchema,
  getProductsByCategoryInputSchema,
} from './schema';

// Import handlers
import { createCategory } from './handlers/create_category';
import { getCategories } from './handlers/get_categories';
import { updateCategory } from './handlers/update_category';
import { createProduct } from './handlers/create_product';
import { getProducts } from './handlers/get_products';
import { getProductsByCategory } from './handlers/get_products_by_category';
import { updateProduct } from './handlers/update_product';
import { createProductVariation } from './handlers/create_product_variation';
import { getProductVariations } from './handlers/get_product_variations';
import { createAddon } from './handlers/create_addon';
import { getAddons } from './handlers/get_addons';
import { getProductAddons } from './handlers/get_product_addons';
import { createDeliveryArea } from './handlers/create_delivery_area';
import { getDeliveryAreas } from './handlers/get_delivery_areas';
import { createCustomer } from './handlers/create_customer';
import { createOrder } from './handlers/create_order';
import { getOrders } from './handlers/get_orders';
import { getOrdersByStatus } from './handlers/get_orders_by_status';
import { getOrderDetails } from './handlers/get_order_details';
import { updateOrderStatus } from './handlers/update_order_status';
import { updatePaymentStatus } from './handlers/update_payment_status';
import { getDailySales } from './handlers/get_daily_sales';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  // Health check
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Category management
  createCategory: publicProcedure
    .input(createCategoryInputSchema)
    .mutation(({ input }) => createCategory(input)),
  
  getCategories: publicProcedure
    .query(() => getCategories()),
  
  updateCategory: publicProcedure
    .input(updateCategoryInputSchema)
    .mutation(({ input }) => updateCategory(input)),

  // Product management
  createProduct: publicProcedure
    .input(createProductInputSchema)
    .mutation(({ input }) => createProduct(input)),
  
  getProducts: publicProcedure
    .query(() => getProducts()),
  
  getProductsByCategory: publicProcedure
    .input(getProductsByCategoryInputSchema)
    .query(({ input }) => getProductsByCategory(input)),
  
  updateProduct: publicProcedure
    .input(updateProductInputSchema)
    .mutation(({ input }) => updateProduct(input)),

  // Product variation management
  createProductVariation: publicProcedure
    .input(createProductVariationInputSchema)
    .mutation(({ input }) => createProductVariation(input)),
  
  getProductVariations: publicProcedure
    .input(z.object({ productId: z.number() }))
    .query(({ input }) => getProductVariations(input.productId)),

  // Addon management
  createAddon: publicProcedure
    .input(createAddonInputSchema)
    .mutation(({ input }) => createAddon(input)),
  
  getAddons: publicProcedure
    .query(() => getAddons()),
  
  getProductAddons: publicProcedure
    .input(z.object({ productId: z.number() }))
    .query(({ input }) => getProductAddons(input.productId)),

  // Delivery area management
  createDeliveryArea: publicProcedure
    .input(createDeliveryAreaInputSchema)
    .mutation(({ input }) => createDeliveryArea(input)),
  
  getDeliveryAreas: publicProcedure
    .query(() => getDeliveryAreas()),

  // Customer management
  createCustomer: publicProcedure
    .input(createCustomerInputSchema)
    .mutation(({ input }) => createCustomer(input)),

  // Order management
  createOrder: publicProcedure
    .input(createOrderInputSchema)
    .mutation(({ input }) => createOrder(input)),
  
  getOrders: publicProcedure
    .query(() => getOrders()),
  
  getOrdersByStatus: publicProcedure
    .input(getOrdersByStatusInputSchema)
    .query(({ input }) => getOrdersByStatus(input)),
  
  getOrderDetails: publicProcedure
    .input(z.object({ orderId: z.number() }))
    .query(({ input }) => getOrderDetails(input.orderId)),
  
  updateOrderStatus: publicProcedure
    .input(updateOrderStatusInputSchema)
    .mutation(({ input }) => updateOrderStatus(input)),
  
  updatePaymentStatus: publicProcedure
    .input(updatePaymentStatusInputSchema)
    .mutation(({ input }) => updatePaymentStatus(input)),

  // Sales monitoring
  getDailySales: publicProcedure
    .input(getDailySalesInputSchema)
    .query(({ input }) => getDailySales(input)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`TRPC server listening at port: ${port}`);
}

start();