import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { trpc } from '@/utils/trpc';

interface DailySalesData {
  date: string;
  total_orders: number;
  total_revenue: number;
  total_delivery_fees: number;
  orders_by_status: {
    order_received: number;
    being_prepared: number;
    being_delivered: number;
    delivered: number;
  };
  payment_methods: {
    cod: number;
    bank_transfer: number;
  };
}

function SalesMonitoring() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [salesData, setSalesData] = useState<DailySalesData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadSalesData = async (date: string) => {
    setIsLoading(true);
    try {
      const result = await trpc.getDailySales.query({ date });
      setSalesData(result as DailySalesData);
    } catch (error) {
      console.error('Failed to load sales data:', error);
      alert('Failed to load sales data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (selectedDate) {
      loadSalesData(selectedDate);
    }
  }, [selectedDate]);

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedDate(e.target.value);
  };

  const formatCurrency = (amount: number) => {
    return `$${amount.toFixed(2)}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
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

  const formatStatusText = (status: string) => {
    return status.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">Sales Monitoring</h2>
        <div className="flex items-center space-x-4">
          <Label htmlFor="date-picker">Select Date:</Label>
          <Input
            id="date-picker"
            type="date"
            value={selectedDate}
            onChange={handleDateChange}
            className="w-48"
          />
          <Button 
            onClick={() => loadSalesData(selectedDate)}
            disabled={isLoading}
            variant="outline"
          >
            {isLoading ? 'Loading...' : 'Refresh'}
          </Button>
        </div>
      </div>

      {salesData ? (
        <div className="space-y-6">
          {/* Header with date */}
          <div className="text-center">
            <h3 className="text-xl font-semibold text-gray-700">
              Sales Report for {formatDate(salesData.date)}
            </h3>
          </div>

          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="bg-green-50 border-green-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-green-700">Total Sales</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {formatCurrency(salesData.total_revenue)}
                </div>
                <p className="text-xs text-green-600">Revenue generated</p>
              </CardContent>
            </Card>

            <Card className="bg-blue-50 border-blue-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-blue-700">Total Orders</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">{salesData.total_orders}</div>
                <p className="text-xs text-blue-600">Orders received</p>
              </CardContent>
            </Card>

            <Card className="bg-purple-50 border-purple-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-purple-700">Average Order Value</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-purple-600">
                  {formatCurrency(salesData.total_orders > 0 ? salesData.total_revenue / salesData.total_orders : 0)}
                </div>
                <p className="text-xs text-purple-600">Per order</p>
              </CardContent>
            </Card>

            <Card className="bg-orange-50 border-orange-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-orange-700">Delivery Fees</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-orange-600">
                  {formatCurrency(salesData.total_delivery_fees)}
                </div>
                <p className="text-xs text-orange-600">Total collected</p>
              </CardContent>
            </Card>
          </div>

          {/* Order Status Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>Order Status Breakdown</CardTitle>
              <CardDescription>Distribution of orders by current status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {Object.entries(salesData.orders_by_status).map(([status, count]) => (
                  <div key={status} className="text-center">
                    <div className="flex flex-col items-center space-y-2">
                      <Badge className={getStatusColor(status)}>
                        {formatStatusText(status)}
                      </Badge>
                      <div className="text-xl font-bold">{count}</div>
                      <div className="text-xs text-gray-500">
                        {salesData.total_orders > 0 
                          ? `${Math.round((count / salesData.total_orders) * 100)}%`
                          : '0%'
                        }
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Payment Methods */}
          <Card>
            <CardHeader>
              <CardTitle>Payment Methods</CardTitle>
              <CardDescription>Breakdown by payment preference</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-8">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {salesData.payment_methods.cod}
                  </div>
                  <div className="text-sm text-gray-600 mb-2">Cash on Delivery</div>
                  <div className="text-xs text-gray-500">
                    {salesData.total_orders > 0 
                      ? `${Math.round((salesData.payment_methods.cod / salesData.total_orders) * 100)}%`
                      : '0%'
                    } of orders
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {salesData.payment_methods.bank_transfer}
                  </div>
                  <div className="text-sm text-gray-600 mb-2">Bank Transfer</div>
                  <div className="text-xs text-gray-500">
                    {salesData.total_orders > 0 
                      ? `${Math.round((salesData.payment_methods.bank_transfer / salesData.total_orders) * 100)}%`
                      : '0%'
                    } of orders
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Order Completion */}
          <Card>
            <CardHeader>
              <CardTitle>Order Completion</CardTitle>
              <CardDescription>Delivery performance</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-600">Completed Orders:</span>
                  <div className="flex items-center space-x-2">
                    <Badge className="bg-green-100 text-green-800">
                      {salesData.orders_by_status.delivered}
                    </Badge>
                    <span className="text-sm text-gray-500">
                      ({salesData.total_orders > 0 
                        ? Math.round((salesData.orders_by_status.delivered / salesData.total_orders) * 100)
                        : 0}%)
                    </span>
                  </div>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-600">Pending Orders:</span>
                  <div className="flex items-center space-x-2">
                    <Badge className="bg-yellow-100 text-yellow-800">
                      {salesData.orders_by_status.order_received + salesData.orders_by_status.being_prepared + salesData.orders_by_status.being_delivered}
                    </Badge>
                    <span className="text-sm text-gray-500">
                      ({salesData.total_orders > 0 
                        ? Math.round(((salesData.orders_by_status.order_received + salesData.orders_by_status.being_prepared + salesData.orders_by_status.being_delivered) / salesData.total_orders) * 100)
                        : 0}%)
                    </span>
                  </div>
                </div>

                <Separator />
                
                <div className="text-center">
                  <div className="text-sm text-gray-600 mb-2">Completion Rate</div>
                  <div className="text-3xl font-bold text-green-600">
                    {salesData.total_orders > 0 
                      ? Math.round((salesData.orders_by_status.delivered / salesData.total_orders) * 100)
                      : 0}%
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Daily Insights */}
          <Card className="bg-gray-50">
            <CardHeader>
              <CardTitle>Daily Insights</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                {salesData.total_orders === 0 && (
                  <p className="text-gray-500">No orders received on this date.</p>
                )}
                {salesData.total_orders > 0 && (
                  <>
                    <p>
                      <strong>Busiest payment method:</strong>{' '}
                      {salesData.payment_methods.cod >= salesData.payment_methods.bank_transfer 
                        ? 'Cash on Delivery' 
                        : 'Bank Transfer'}
                    </p>
                    <p>
                      <strong>Revenue breakdown:</strong>{' '}
                      {formatCurrency(salesData.total_revenue - salesData.total_delivery_fees)} from food sales, {' '}
                      {formatCurrency(salesData.total_delivery_fees)} from delivery fees
                    </p>
                    {salesData.orders_by_status.delivered / salesData.total_orders >= 0.8 ? (
                      <p className="text-green-600">
                        <strong>Great job!</strong> High completion rate indicates excellent service.
                      </p>
                    ) : (
                      <p className="text-orange-600">
                        <strong>Opportunity:</strong> Consider improving order completion rate.
                      </p>
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        !isLoading && (
          <Card>
            <CardContent className="text-center py-8">
              <p className="text-gray-500">Select a date to view sales data.</p>
            </CardContent>
          </Card>
        )
      )}

      {isLoading && (
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-gray-500">Loading sales data...</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default SalesMonitoring;