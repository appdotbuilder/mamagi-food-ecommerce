import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { trpc } from '@/utils/trpc';
import type { 
  Product, 
  Category, 
  Addon,
  CreateProductInput, 
  UpdateProductInput,
  CreateProductVariationInput,
  CreateAddonInput
} from '../../../../server/src/schema';

function ProductManagement() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [addons, setAddons] = useState<Addon[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');

  // Product dialog states
  const [isCreateProductDialogOpen, setIsCreateProductDialogOpen] = useState(false);
  const [isEditProductDialogOpen, setIsEditProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Variation dialog states
  const [isCreateVariationDialogOpen, setIsCreateVariationDialogOpen] = useState(false);
  const [selectedProductForVariation, setSelectedProductForVariation] = useState<Product | null>(null);

  // Addon dialog states
  const [isCreateAddonDialogOpen, setIsCreateAddonDialogOpen] = useState(false);

  const [productFormData, setProductFormData] = useState<CreateProductInput>({
    category_id: 0,
    name: '',
    description: null,
    base_price: 0,
    image_url: null,
    is_active: true
  });

  const [variationFormData, setVariationFormData] = useState<CreateProductVariationInput>({
    product_id: 0,
    name: '',
    price_modifier: 0,
    is_active: true
  });

  const [addonFormData, setAddonFormData] = useState<CreateAddonInput>({
    name: '',
    price: 0,
    is_active: true
  });

  const loadData = useCallback(async () => {
    try {
      const [productsResult, categoriesResult, addonsResult] = await Promise.all([
        trpc.getProducts.query(),
        trpc.getCategories.query(),
        trpc.getAddons.query()
      ]);
      
      setProducts(productsResult);
      setCategories(categoriesResult);
      setAddons(addonsResult);
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productFormData.category_id) {
      alert('Please select a category');
      return;
    }

    setIsLoading(true);
    try {
      const newProduct = await trpc.createProduct.mutate(productFormData);
      setProducts((prev: Product[]) => [...prev, newProduct]);
      setProductFormData({
        category_id: 0,
        name: '',
        description: null,
        base_price: 0,
        image_url: null,
        is_active: true
      });
      setIsCreateProductDialogOpen(false);
    } catch (error) {
      console.error('Failed to create product:', error);
      alert('Failed to create product. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    
    setIsLoading(true);
    try {
      const updateData: UpdateProductInput = {
        id: editingProduct.id,
        category_id: productFormData.category_id,
        name: productFormData.name,
        description: productFormData.description,
        base_price: productFormData.base_price,
        image_url: productFormData.image_url,
        is_active: productFormData.is_active
      };
      
      const updatedProduct = await trpc.updateProduct.mutate(updateData);
      setProducts((prev: Product[]) => 
        prev.map(prod => prod.id === updatedProduct.id ? updatedProduct : prod)
      );
      setIsEditProductDialogOpen(false);
      setEditingProduct(null);
    } catch (error) {
      console.error('Failed to update product:', error);
      alert('Failed to update product. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateVariation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductForVariation) return;

    setIsLoading(true);
    try {
      await trpc.createProductVariation.mutate({
        ...variationFormData,
        product_id: selectedProductForVariation.id
      });
      
      setVariationFormData({
        product_id: 0,
        name: '',
        price_modifier: 0,
        is_active: true
      });
      setIsCreateVariationDialogOpen(false);
      setSelectedProductForVariation(null);
      
      alert('Product variation created successfully!');
    } catch (error) {
      console.error('Failed to create variation:', error);
      alert('Failed to create variation. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateAddon = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const newAddon = await trpc.createAddon.mutate(addonFormData);
      setAddons((prev: Addon[]) => [...prev, newAddon]);
      setAddonFormData({
        name: '',
        price: 0,
        is_active: true
      });
      setIsCreateAddonDialogOpen(false);
    } catch (error) {
      console.error('Failed to create addon:', error);
      alert('Failed to create addon. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const openEditProductDialog = (product: Product) => {
    setEditingProduct(product);
    setProductFormData({
      category_id: product.category_id,
      name: product.name,
      description: product.description,
      base_price: product.base_price,
      image_url: product.image_url,
      is_active: product.is_active
    });
    setIsEditProductDialogOpen(true);
  };

  const openCreateVariationDialog = (product: Product) => {
    setSelectedProductForVariation(product);
    setVariationFormData({
      product_id: product.id,
      name: '',
      price_modifier: 0,
      is_active: true
    });
    setIsCreateVariationDialogOpen(true);
  };

  const toggleProductStatus = async (product: Product) => {
    try {
      const updateData: UpdateProductInput = {
        id: product.id,
        is_active: !product.is_active
      };
      
      const updatedProduct = await trpc.updateProduct.mutate(updateData);
      setProducts((prev: Product[]) => 
        prev.map(prod => prod.id === updatedProduct.id ? updatedProduct : prod)
      );
    } catch (error) {
      console.error('Failed to toggle product status:', error);
      alert('Failed to update product status.');
    }
  };

  const filteredProducts = selectedCategoryFilter === 'all' 
    ? products 
    : products.filter(product => product.category_id === parseInt(selectedCategoryFilter));

  const getCategoryName = (categoryId: number) => {
    const category = categories.find(cat => cat.id === categoryId);
    return category ? category.name : 'Unknown Category';
  };

  const activeCategories = categories.filter(cat => cat.is_active);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">Product Management</h2>
        <div className="flex space-x-2">
          <Button 
            variant="outline" 
            onClick={() => setIsCreateAddonDialogOpen(true)}
            className="bg-green-50 border-green-200 text-green-700 hover:bg-green-100"
          >
            Add Addon
          </Button>
          <Button 
            onClick={() => setIsCreateProductDialogOpen(true)}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Add New Product
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center space-x-4">
        <Label htmlFor="category-filter">Filter by Category:</Label>
        <Select value={selectedCategoryFilter} onValueChange={setSelectedCategoryFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Select category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {activeCategories.map((category: Category) => (
              <SelectItem key={category.id} value={category.id.toString()}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Tabs defaultValue="products" className="space-y-4">
        <TabsList>
          <TabsTrigger value="products">Products</TabsTrigger>
          <TabsTrigger value="addons">Add-ons</TabsTrigger>
        </TabsList>

        <TabsContent value="products">
          {/* Products Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product: Product) => (
              <Card key={product.id} className={`${!product.is_active ? 'opacity-60' : ''}`}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <CardTitle className="flex items-center space-x-2">
                        <span>{product.name}</span>
                        <Badge variant={product.is_active ? "default" : "secondary"}>
                          {product.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </CardTitle>
                      <CardDescription className="mt-1">
                        {getCategoryName(product.category_id)}
                      </CardDescription>
                      {product.description && (
                        <CardDescription className="mt-1">{product.description}</CardDescription>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-semibold text-blue-600">
                        ${product.base_price.toFixed(2)}
                      </span>
                      <div className="text-sm text-gray-500">
                        Added: {product.created_at.toLocaleDateString()}
                      </div>
                    </div>
                    <div className="flex justify-between space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditProductDialog(product)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openCreateVariationDialog(product)}
                        className="text-blue-600 hover:bg-blue-50"
                      >
                        Add Variation
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            className={product.is_active ? "text-red-600 hover:bg-red-50" : "text-green-600 hover:bg-green-50"}
                          >
                            {product.is_active ? 'Deactivate' : 'Activate'}
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>
                              {product.is_active ? 'Deactivate' : 'Activate'} Product
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to {product.is_active ? 'deactivate' : 'activate'} "{product.name}"?
                              {product.is_active && ' This will hide the product from customers.'}
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => toggleProductStatus(product)}>
                              {product.is_active ? 'Deactivate' : 'Activate'}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredProducts.length === 0 && (
            <div className="text-center py-8">
              <p className="text-gray-500 mb-4">No products found.</p>
              <Button onClick={() => setIsCreateProductDialogOpen(true)}>
                Create Your First Product
              </Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="addons">
          {/* Addons Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {addons.map((addon: Addon) => (
              <Card key={addon.id} className={`${!addon.is_active ? 'opacity-60' : ''}`}>
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-semibold">{addon.name}</h4>
                    <Badge variant={addon.is_active ? "default" : "secondary"} className="text-xs">
                      {addon.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <p className="text-lg font-bold text-green-600">${addon.price.toFixed(2)}</p>
                  <p className="text-xs text-gray-500">Added: {addon.created_at.toLocaleDateString()}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {addons.length === 0 && (
            <div className="text-center py-8">
              <p className="text-gray-500 mb-4">No add-ons found.</p>
              <Button onClick={() => setIsCreateAddonDialogOpen(true)}>
                Create Your First Add-on
              </Button>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Create Product Dialog */}
      <Dialog open={isCreateProductDialogOpen} onOpenChange={setIsCreateProductDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Product</DialogTitle>
            <DialogDescription>
              Add a new food product to your menu.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateProduct}>
            <div className="space-y-4 py-4">
              <div>
                <Label htmlFor="category">Category *</Label>
                <Select 
                  value={productFormData.category_id.toString()} 
                  onValueChange={(value: string) =>
                    setProductFormData((prev: CreateProductInput) => ({ ...prev, category_id: parseInt(value) }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeCategories.map((category: Category) => (
                      <SelectItem key={category.id} value={category.id.toString()}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="name">Product Name *</Label>
                <Input
                  id="name"
                  value={productFormData.name}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setProductFormData((prev: CreateProductInput) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Enter product name"
                  required
                />
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={productFormData.description || ''}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setProductFormData((prev: CreateProductInput) => ({ 
                      ...prev, 
                      description: e.target.value || null 
                    }))
                  }
                  placeholder="Enter product description"
                />
              </div>
              <div>
                <Label htmlFor="base_price">Base Price *</Label>
                <Input
                  id="base_price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={productFormData.base_price}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setProductFormData((prev: CreateProductInput) => ({ 
                      ...prev, 
                      base_price: parseFloat(e.target.value) || 0 
                    }))
                  }
                  placeholder="0.00"
                  required
                />
              </div>
              <div>
                <Label htmlFor="image_url">Image URL</Label>
                <Input
                  id="image_url"
                  type="url"
                  value={productFormData.image_url || ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setProductFormData((prev: CreateProductInput) => ({ 
                      ...prev, 
                      image_url: e.target.value || null 
                    }))
                  }
                  placeholder="Enter image URL"
                />
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="is_active"
                  checked={productFormData.is_active}
                  onCheckedChange={(checked: boolean) =>
                    setProductFormData((prev: CreateProductInput) => ({ ...prev, is_active: checked }))
                  }
                />
                <Label htmlFor="is_active">Active</Label>
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Creating...' : 'Create Product'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Product Dialog */}
      <Dialog open={isEditProductDialogOpen} onOpenChange={setIsEditProductDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Product</DialogTitle>
            <DialogDescription>
              Update the product information.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditProduct}>
            <div className="space-y-4 py-4">
              <div>
                <Label htmlFor="edit-category">Category *</Label>
                <Select 
                  value={productFormData.category_id.toString()} 
                  onValueChange={(value: string) =>
                    setProductFormData((prev: CreateProductInput) => ({ ...prev, category_id: parseInt(value) }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeCategories.map((category: Category) => (
                      <SelectItem key={category.id} value={category.id.toString()}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="edit-name">Product Name *</Label>
                <Input
                  id="edit-name"
                  value={productFormData.name}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setProductFormData((prev: CreateProductInput) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Enter product name"
                  required
                />
              </div>
              <div>
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  value={productFormData.description || ''}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setProductFormData((prev: CreateProductInput) => ({ 
                      ...prev, 
                      description: e.target.value || null 
                    }))
                  }
                  placeholder="Enter product description"
                />
              </div>
              <div>
                <Label htmlFor="edit-base_price">Base Price *</Label>
                <Input
                  id="edit-base_price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={productFormData.base_price}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setProductFormData((prev: CreateProductInput) => ({ 
                      ...prev, 
                      base_price: parseFloat(e.target.value) || 0 
                    }))
                  }
                  placeholder="0.00"
                  required
                />
              </div>
              <div>
                <Label htmlFor="edit-image_url">Image URL</Label>
                <Input
                  id="edit-image_url"
                  type="url"
                  value={productFormData.image_url || ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setProductFormData((prev: CreateProductInput) => ({ 
                      ...prev, 
                      image_url: e.target.value || null 
                    }))
                  }
                  placeholder="Enter image URL"
                />
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="edit-is_active"
                  checked={productFormData.is_active}
                  onCheckedChange={(checked: boolean) =>
                    setProductFormData((prev: CreateProductInput) => ({ ...prev, is_active: checked }))
                  }
                />
                <Label htmlFor="edit-is_active">Active</Label>
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Updating...' : 'Update Product'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create Variation Dialog */}
      <Dialog open={isCreateVariationDialogOpen} onOpenChange={setIsCreateVariationDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Product Variation</DialogTitle>
            <DialogDescription>
              Add a new variation for "{selectedProductForVariation?.name}" (e.g., size options).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateVariation}>
            <div className="space-y-4 py-4">
              <div>
                <Label htmlFor="variation-name">Variation Name *</Label>
                <Input
                  id="variation-name"
                  value={variationFormData.name}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setVariationFormData((prev: CreateProductVariationInput) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g., Small, Medium, Large"
                  required
                />
              </div>
              <div>
                <Label htmlFor="price_modifier">Price Modifier *</Label>
                <Input
                  id="price_modifier"
                  type="number"
                  step="0.01"
                  value={variationFormData.price_modifier}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setVariationFormData((prev: CreateProductVariationInput) => ({ 
                      ...prev, 
                      price_modifier: parseFloat(e.target.value) || 0 
                    }))
                  }
                  placeholder="0.00 (use negative values for discounts)"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Amount to add/subtract from base price. Use negative values for discounts.
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="variation-is_active"
                  checked={variationFormData.is_active}
                  onCheckedChange={(checked: boolean) =>
                    setVariationFormData((prev: CreateProductVariationInput) => ({ ...prev, is_active: checked }))
                  }
                />
                <Label htmlFor="variation-is_active">Active</Label>
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Creating...' : 'Create Variation'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create Addon Dialog */}
      <Dialog open={isCreateAddonDialogOpen} onOpenChange={setIsCreateAddonDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Add-on</DialogTitle>
            <DialogDescription>
              Add a new add-on that customers can choose for their orders.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateAddon}>
            <div className="space-y-4 py-4">
              <div>
                <Label htmlFor="addon-name">Add-on Name *</Label>
                <Input
                  id="addon-name"
                  value={addonFormData.name}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setAddonFormData((prev: CreateAddonInput) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g., Extra Sauce, Extra Cheese"
                  required
                />
              </div>
              <div>
                <Label htmlFor="addon-price">Price *</Label>
                <Input
                  id="addon-price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={addonFormData.price}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setAddonFormData((prev: CreateAddonInput) => ({ 
                      ...prev, 
                      price: parseFloat(e.target.value) || 0 
                    }))
                  }
                  placeholder="0.00"
                  required
                />
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="addon-is_active"
                  checked={addonFormData.is_active}
                  onCheckedChange={(checked: boolean) =>
                    setAddonFormData((prev: CreateAddonInput) => ({ ...prev, is_active: checked }))
                  }
                />
                <Label htmlFor="addon-is_active">Active</Label>
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Creating...' : 'Create Add-on'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default ProductManagement;