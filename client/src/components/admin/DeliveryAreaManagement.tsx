import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { trpc } from '@/utils/trpc';
import type { DeliveryArea, CreateDeliveryAreaInput } from '../../../../server/src/schema';

function DeliveryAreaManagement() {
  const [deliveryAreas, setDeliveryAreas] = useState<DeliveryArea[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  const [formData, setFormData] = useState<CreateDeliveryAreaInput>({
    name: '',
    delivery_fee: 0,
    is_active: true
  });

  const loadDeliveryAreas = useCallback(async () => {
    try {
      const result = await trpc.getDeliveryAreas.query();
      setDeliveryAreas(result);
    } catch (error) {
      console.error('Failed to load delivery areas:', error);
    }
  }, []);

  useEffect(() => {
    loadDeliveryAreas();
  }, [loadDeliveryAreas]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const newDeliveryArea = await trpc.createDeliveryArea.mutate(formData);
      setDeliveryAreas((prev: DeliveryArea[]) => [...prev, newDeliveryArea]);
      setFormData({
        name: '',
        delivery_fee: 0,
        is_active: true
      });
      setIsCreateDialogOpen(false);
    } catch (error) {
      console.error('Failed to create delivery area:', error);
      alert('Failed to create delivery area. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const activeAreas = deliveryAreas.filter((area: DeliveryArea) => area.is_active);
  const inactiveAreas = deliveryAreas.filter((area: DeliveryArea) => !area.is_active);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">Delivery Area Management</h2>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              Add New Delivery Area
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Delivery Area</DialogTitle>
              <DialogDescription>
                Add a new delivery area with its delivery fee.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate}>
              <div className="space-y-4 py-4">
                <div>
                  <Label htmlFor="name">Area Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setFormData((prev: CreateDeliveryAreaInput) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="e.g., Downtown, Uptown, City Center"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="delivery_fee">Delivery Fee *</Label>
                  <Input
                    id="delivery_fee"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.delivery_fee}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setFormData((prev: CreateDeliveryAreaInput) => ({ 
                        ...prev, 
                        delivery_fee: parseFloat(e.target.value) || 0 
                      }))
                    }
                    placeholder="0.00"
                    required
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="is_active"
                    checked={formData.is_active}
                    onCheckedChange={(checked: boolean) =>
                      setFormData((prev: CreateDeliveryAreaInput) => ({ ...prev, is_active: checked }))
                    }
                  />
                  <Label htmlFor="is_active">Active (Available for Delivery)</Label>
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Creating...' : 'Create Delivery Area'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Active Delivery Areas */}
      <div>
        <h3 className="text-xl font-semibold mb-4 text-green-700">Active Delivery Areas</h3>
        {activeAreas.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <p className="text-gray-500 mb-4">No active delivery areas found.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeAreas.map((area: DeliveryArea) => (
              <Card key={area.id} className="border-green-200">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <CardTitle className="flex items-center space-x-2">
                        <span>{area.name}</span>
                        <Badge className="bg-green-100 text-green-800">Active</Badge>
                      </CardTitle>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-600">Delivery Fee:</span>
                      <span className="text-lg font-bold text-green-600">
                        ${area.delivery_fee.toFixed(2)}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500">
                      Created: {area.created_at.toLocaleDateString()}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Inactive Delivery Areas */}
      {inactiveAreas.length > 0 && (
        <div>
          <h3 className="text-xl font-semibold mb-4 text-gray-600">Inactive Delivery Areas</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {inactiveAreas.map((area: DeliveryArea) => (
              <Card key={area.id} className="opacity-60 border-gray-200">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <CardTitle className="flex items-center space-x-2">
                        <span>{area.name}</span>
                        <Badge variant="secondary">Inactive</Badge>
                      </CardTitle>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-600">Delivery Fee:</span>
                      <span className="text-lg font-bold text-gray-600">
                        ${area.delivery_fee.toFixed(2)}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500">
                      Created: {area.created_at.toLocaleDateString()}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Summary Stats */}
      <Card className="bg-blue-50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-lg text-blue-800">Delivery Area Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{deliveryAreas.length}</div>
              <div className="text-sm text-gray-600">Total Areas</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{activeAreas.length}</div>
              <div className="text-sm text-gray-600">Active Areas</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-600">{inactiveAreas.length}</div>
              <div className="text-sm text-gray-600">Inactive Areas</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                ${activeAreas.length > 0 
                  ? (activeAreas.reduce((sum, area) => sum + area.delivery_fee, 0) / activeAreas.length).toFixed(2)
                  : '0.00'
                }
              </div>
              <div className="text-sm text-gray-600">Avg. Fee</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {deliveryAreas.length === 0 && (
        <div className="text-center py-8">
          <p className="text-gray-500 mb-4">No delivery areas found.</p>
          <Button onClick={() => setIsCreateDialogOpen(true)}>
            Create Your First Delivery Area
          </Button>
        </div>
      )}
    </div>
  );
}

export default DeliveryAreaManagement;