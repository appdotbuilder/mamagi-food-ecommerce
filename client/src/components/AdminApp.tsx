import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import CategoryManagement from '@/components/admin/CategoryManagement';
import ProductManagement from '@/components/admin/ProductManagement';
import OrderManagement from '@/components/admin/OrderManagement';
import DeliveryAreaManagement from '@/components/admin/DeliveryAreaManagement';
import SalesMonitoring from '@/components/admin/SalesMonitoring';

interface AdminAppProps {
  onSwitchToCustomer: () => void;
}

function AdminApp({ onSwitchToCustomer }: AdminAppProps) {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Admin Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="text-3xl">🍜</span>
              <h1 className="text-2xl font-bold text-gray-800">Mamagi Admin</h1>
              <Badge variant="secondary" className="bg-blue-100 text-blue-700">Management Panel</Badge>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="outline" onClick={onSwitchToCustomer}>
                View Customer Site
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Admin Content */}
      <main className="container mx-auto px-4 py-8">
        <Tabs defaultValue="orders" className="space-y-4">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="orders">Orders</TabsTrigger>
            <TabsTrigger value="products">Products</TabsTrigger>
            <TabsTrigger value="categories">Categories</TabsTrigger>
            <TabsTrigger value="delivery">Delivery Areas</TabsTrigger>
            <TabsTrigger value="sales">Sales</TabsTrigger>
          </TabsList>
          
          <TabsContent value="orders">
            <OrderManagement />
          </TabsContent>
          
          <TabsContent value="products">
            <ProductManagement />
          </TabsContent>
          
          <TabsContent value="categories">
            <CategoryManagement />
          </TabsContent>
          
          <TabsContent value="delivery">
            <DeliveryAreaManagement />
          </TabsContent>
          
          <TabsContent value="sales">
            <SalesMonitoring />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

export default AdminApp;