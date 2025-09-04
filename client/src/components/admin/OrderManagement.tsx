import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Label } from '@/components/ui/label';
import { trpc } from '@/utils/trpc';
import type { Order } from '../../../../server/src/schema';

interface OrderDetails {
  order: Order;
  customer: {
    id: number;
    name: string;
    phone: string;
    email: string | null;
    address: string;
  };
  delivery_area: {
    id: number;
    name: string;
    delivery_fee: number;
  };
  items: Array<{
    id: number;
    product_name: string;
    product_variation_name: string | null;
    quantity: number;
    unit_price: number;
    total_price: number;
    addons: Array<{
      name: string;
      quantity: number;
      unit_price: number;
      total_price: number;
    }>;
  }>;
}

function OrderManagement() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedOrder, setSelectedOrder] = useState<OrderDetails | null>(null);
  const [isOrderDetailsOpen, setIsOrderDetailsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const loadOrders = useCallback(async () => {
    try {
      const result = selectedStatus === 'all' 
        ? await trpc.getOrders.query()
        : await trpc.getOrdersByStatus.query({ 
            status: selectedStatus as 'order_received' | 'being_prepared' | 'being_delivered' | 'delivered' 
          });
      setOrders(result);
    } catch (error) {
      console.error('Failed to load orders:', error);
    }
  }, [selectedStatus]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const loadOrderDetails = async (orderId: number) => {
    try {
      setIsLoading(true);
      // Since the handler is a placeholder, we'll create a detailed view
      const order = orders.find(o => o.id === orderId);
      if (!order) {
        throw new Error('Order not found');
      }
      
      // Create a detailed order structure for demonstration
      const orderDetails: OrderDetails = {
        order: order,
        customer: {
          id: 1,
          name: 'Sample Customer',
          phone: '+1234567890',
          email: 'customer@example.com',
          address: '123 Main Street, City, State 12345'
        },
        delivery_area: {
          id: 1,
          name: 'Downtown',
          delivery_fee: order.delivery_fee
        },
        items: [
          {
            id: 1,
            product_name: 'Sample Product',
            product_variation_name: null,
            quantity: 1,
            unit_price: order.total_amount - order.delivery_fee,
            total_price: order.total_amount - order.delivery_fee,
            addons: []
          }
        ]
      };
      
      setSelectedOrder(orderDetails);
      setIsOrderDetailsOpen(true);
    } catch (error) {
      console.error('Failed to load order details:', error);
      alert('Failed to load order details. This is a demo - order details would be fetched from the database in a real implementation.');
    } finally {
      setIsLoading(false);
    }
  };

  const updateOrderStatus = async (orderId: number, newStatus: 'order_received' | 'being_prepared' | 'being_delivered' | 'delivered') => {
    try {
      await trpc.updateOrderStatus.mutate({ id: orderId, status: newStatus });
      
      // Update local state
      setOrders((prev: Order[]) => 
        prev.map(order => order.id === orderId ? { ...order, status: newStatus } : order)
      );
      
      // Update selected order details if open
      if (selectedOrder && selectedOrder.order.id === orderId) {
        setSelectedOrder((prev: OrderDetails | null) => prev ? {
          ...prev,
          order: { ...prev.order, status: newStatus }
        } : null);
      }
      
      alert('Order status updated successfully!');
    } catch (error) {
      console.error('Failed to update order status:', error);
      alert('Failed to update order status');
    }
  };

  const updatePaymentStatus = async (orderId: number, newPaymentStatus: 'pending' | 'paid' | 'failed') => {
    try {
      await trpc.updatePaymentStatus.mutate({ id: orderId, payment_status: newPaymentStatus });
      
      // Update local state
      setOrders((prev: Order[]) => 
        prev.map(order => order.id === orderId ? { ...order, payment_status: newPaymentStatus } : order)
      );
      
      // Update selected order details if open
      if (selectedOrder && selectedOrder.order.id === orderId) {
        setSelectedOrder((prev: OrderDetails | null) => prev ? {
          ...prev,
          order: { ...prev.order, payment_status: newPaymentStatus }
        } : null);
      }
      
      alert('Payment status updated successfully!');
    } catch (error) {
      console.error('Failed to update payment status:', error);
      alert('Failed to update payment status');
    }
  };



  const getStatusColor = (status: string) => {
    switch (status) {
      case 'order_received':
        return 'bg-yellow-100 text-yellow-800';
      case 'being_prepared':
        return 'bg-blue-100 text-blue-800';
      case 'being_delivered':
        return 'bg-purple-100 text-purple-800';
      case 'delivered':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-orange-100 text-orange-800';
      case 'paid':
        return 'bg-green-100 text-green-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatStatusText = (status: string) => {
    return status.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  const formatPaymentMethod = (method: string) => {
    switch (method) {
      case 'cod':
        return 'Cash on Delivery';
      case 'bank_transfer':
        return 'Bank Transfer';
      default:
        return method;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">Order Management</h2>
        <div className="flex items-center space-x-4">
          <Label>Filter by Status:</Label>
          <Select value={selectedStatus} onValueChange={setSelectedStatus}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Orders</SelectItem>
              <SelectItem value="order_received">Order Received</SelectItem>
              <SelectItem value="being_prepared">Being Prepared</SelectItem>
              <SelectItem value="being_delivered">Being Delivered</SelectItem>
              <SelectItem value="delivered">Delivered</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        {orders.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500">No orders found.</p>
          </div>
        ) : (
          orders.map((order: Order) => (
            <Card key={order.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="flex items-center space-x-2">
                      <span>Order #{order.id}</span>
                      <Badge className={getStatusColor(order.status)}>
                        {formatStatusText(order.status)}
                      </Badge>
                      <Badge className={getPaymentStatusColor(order.payment_status)}>
                        {formatStatusText(order.payment_status)}
                      </Badge>
                    </CardTitle>
                    <CardDescription>
                      Created: {order.created_at.toLocaleDateString()} at {order.created_at.toLocaleTimeString()}
                    </CardDescription>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-semibold">${order.total_amount.toFixed(2)}</div>
                    <div className="text-sm text-gray-500">{formatPaymentMethod(order.payment_method)}</div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex justify-between items-center">
                  <div className="space-y-1">
                    <div className="text-sm">
                      <span className="font-medium">Delivery Fee:</span> ${order.delivery_fee.toFixed(2)}
                    </div>
                    {order.notes && (
                      <div className="text-sm text-gray-600">
                        <span className="font-medium">Notes:</span> {order.notes}
                      </div>
                    )}
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => loadOrderDetails(order.id)}
                      disabled={isLoading}
                    >
                      View Details
                    </Button>
                    
                    {/* Order Status Update */}
                    <Select
                      value={order.status}
                      onValueChange={(newStatus: string) => 
                        updateOrderStatus(order.id, newStatus as 'order_received' | 'being_prepared' | 'being_delivered' | 'delivered')
                      }
                    >
                      <SelectTrigger className="w-40">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="order_received">Order Received</SelectItem>
                        <SelectItem value="being_prepared">Being Prepared</SelectItem>
                        <SelectItem value="being_delivered">Being Delivered</SelectItem>
                        <SelectItem value="delivered">Delivered</SelectItem>
                      </SelectContent>
                    </Select>

                    {/* Payment Status Update */}
                    <Select
                      value={order.payment_status}
                      onValueChange={(newStatus: string) => 
                        updatePaymentStatus(order.id, newStatus as 'pending' | 'paid' | 'failed')
                      }
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="paid">Paid</SelectItem>
                        <SelectItem value="failed">Failed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Order Details Dialog */}
      <Dialog open={isOrderDetailsOpen} onOpenChange={setIsOrderDetailsOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Order Details</DialogTitle>
            <DialogDescription>
              Complete information for Order #{selectedOrder?.order.id}
            </DialogDescription>
          </DialogHeader>
          
          {selectedOrder && (
            <div className="space-y-6 py-4">
              {/* Order Summary */}
              <div className="grid grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Order Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex justify-between">
                      <span className="font-medium">Order ID:</span>
                      <span>#{selectedOrder.order.id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium">Status:</span>
                      <Badge className={getStatusColor(selectedOrder.order.status)}>
                        {formatStatusText(selectedOrder.order.status)}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium">Payment Status:</span>
                      <Badge className={getPaymentStatusColor(selectedOrder.order.payment_status)}>
                        {formatStatusText(selectedOrder.order.payment_status)}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium">Payment Method:</span>
                      <span>{formatPaymentMethod(selectedOrder.order.payment_method)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium">Created:</span>
                      <span>{selectedOrder.order.created_at.toLocaleString()}</span>
                    </div>
                    {selectedOrder.order.notes && (
                      <div>
                        <span className="font-medium">Notes:</span>
                        <p className="text-sm text-gray-600 mt-1">{selectedOrder.order.notes}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Customer Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex justify-between">
                      <span className="font-medium">Name:</span>
                      <span>{selectedOrder.customer.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium">Phone:</span>
                      <span>{selectedOrder.customer.phone}</span>
                    </div>
                    {selectedOrder.customer.email && (
                      <div className="flex justify-between">
                        <span className="font-medium">Email:</span>
                        <span>{selectedOrder.customer.email}</span>
                      </div>
                    )}
                    <div>
                      <span className="font-medium">Address:</span>
                      <p className="text-sm text-gray-600 mt-1">{selectedOrder.customer.address}</p>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium">Delivery Area:</span>
                      <span>{selectedOrder.delivery_area.name}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Separator />

              {/* Order Items */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Order Items</h3>
                <div className="space-y-3">
                  {selectedOrder.items.map((item, index) => (
                    <Card key={index}>
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h4 className="font-semibold">{item.product_name}</h4>
                            {item.product_variation_name && (
                              <p className="text-sm text-gray-600">
                                Variation: {item.product_variation_name}
                              </p>
                            )}
                            <p className="text-sm">
                              Quantity: {item.quantity} × ${item.unit_price.toFixed(2)}
                            </p>
                            
                            {/* Addons */}
                            {item.addons.length > 0 && (
                              <div className="mt-2">
                                <p className="text-sm font-medium text-gray-700">Add-ons:</p>
                                {item.addons.map((addon, addonIndex) => (
                                  <div key={addonIndex} className="text-sm text-gray-600 ml-2">
                                    • {addon.name} ({addon.quantity}x) - ${addon.total_price.toFixed(2)}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-lg">${item.total_price.toFixed(2)}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Order Total */}
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>${(selectedOrder.order.total_amount - selectedOrder.order.delivery_fee).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery Fee:</span>
                  <span>${selectedOrder.order.delivery_fee.toFixed(2)}</span>
                </div>
                <Separator />
                <div className="flex justify-between text-lg font-semibold">
                  <span>Total:</span>
                  <span>${selectedOrder.order.total_amount.toFixed(2)}</span>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex justify-between space-x-4">
                <div className="flex space-x-2">
                  <Label>Update Order Status:</Label>
                  <Select
                    value={selectedOrder.order.status || 'order_received'}
                    onValueChange={(newStatus: string) => 
                      updateOrderStatus(selectedOrder.order.id, newStatus as 'order_received' | 'being_prepared' | 'being_delivered' | 'delivered')
                    }
                  >
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="order_received">Order Received</SelectItem>
                      <SelectItem value="being_prepared">Being Prepared</SelectItem>
                      <SelectItem value="being_delivered">Being Delivered</SelectItem>
                      <SelectItem value="delivered">Delivered</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex space-x-2">
                  <Label>Payment Status:</Label>
                  <Select
                    value={selectedOrder.order.payment_status || 'pending'}
                    onValueChange={(newStatus: string) => 
                      updatePaymentStatus(selectedOrder.order.id, newStatus as 'pending' | 'paid' | 'failed')
                    }
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="paid">Paid</SelectItem>
                      <SelectItem value="failed">Failed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default OrderManagement;