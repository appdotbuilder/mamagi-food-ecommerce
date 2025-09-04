import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';
import { trpc } from '@/utils/trpc';
import type { 
  Category, 
  Product, 
  ProductVariation, 
  Addon, 
  DeliveryArea,
  CreateCustomerInput,
  CreateOrderInput
} from '../../../server/src/schema';

interface CartItem {
  product: Product;
  variation: ProductVariation | null;
  addons: Array<{ addon: Addon; quantity: number }>;
  quantity: number;
  totalPrice: number;
}

interface CustomerAppProps {
  onSwitchToAdmin: () => void;
}

function CustomerApp({ onSwitchToAdmin }: CustomerAppProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [deliveryAreas, setDeliveryAreas] = useState<DeliveryArea[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Customer form state
  const [customerData, setCustomerData] = useState<CreateCustomerInput>({
    name: '',
    phone: '',
    email: null,
    address: '',
    delivery_area_id: 0
  });

  const [orderNotes, setOrderNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'bank_transfer'>('cod');

  const loadCategories = useCallback(async () => {
    try {
      const result = await trpc.getCategories.query();
      setCategories(result);
    } catch (error) {
      console.error('Failed to load categories:', error);
      // Handle gracefully - could show a notification or empty state
    }
  }, []);

  const loadProducts = useCallback(async () => {
    try {
      const result = selectedCategory 
        ? await trpc.getProductsByCategory.query({ category_id: selectedCategory })
        : await trpc.getProducts.query();
      setProducts(result);
    } catch (error) {
      console.error('Failed to load products:', error);
      // Handle gracefully - could show a notification or empty state
    }
  }, [selectedCategory]);

  const loadDeliveryAreas = useCallback(async () => {
    try {
      const result = await trpc.getDeliveryAreas.query();
      setDeliveryAreas(result.filter((area: DeliveryArea) => area.is_active));
    } catch (error) {
      console.error('Failed to load delivery areas:', error);
      // Handle gracefully - could show a notification or empty state
    }
  }, []);

  useEffect(() => {
    loadCategories();
    loadDeliveryAreas();
  }, [loadCategories, loadDeliveryAreas]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const addToCart = async (product: Product, variation: ProductVariation | null, selectedAddons: Array<{ addon: Addon; quantity: number }>, quantity: number) => {
    const basePrice = variation ? product.base_price + variation.price_modifier : product.base_price;
    const addonsPrice = selectedAddons.reduce((sum, item) => sum + (item.addon.price * item.quantity), 0);
    const totalPrice = (basePrice + addonsPrice) * quantity;

    const cartItem: CartItem = {
      product,
      variation,
      addons: selectedAddons,
      quantity,
      totalPrice
    };

    setCart((prev: CartItem[]) => [...prev, cartItem]);
  };

  const removeFromCart = (index: number) => {
    setCart((prev: CartItem[]) => prev.filter((_, i) => i !== index));
  };

  const getTotalAmount = () => {
    return cart.reduce((sum, item) => sum + item.totalPrice, 0);
  };

  const getDeliveryFee = () => {
    const area = deliveryAreas.find(area => area.id === customerData.delivery_area_id);
    return area ? area.delivery_fee : 0;
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    if (!customerData.name || !customerData.phone || !customerData.address || !customerData.delivery_area_id) {
      alert('Please fill in all required customer details');
      return;
    }

    setIsLoading(true);
    try {
      // Create customer first
      const customer = await trpc.createCustomer.mutate(customerData);
      
      // Create order items
      const orderItems = cart.map(item => ({
        product_id: item.product.id,
        product_variation_id: item.variation?.id || null,
        quantity: item.quantity,
        addons: item.addons.map(addon => ({
          addon_id: addon.addon.id,
          quantity: addon.quantity
        }))
      }));

      const orderInput: CreateOrderInput = {
        customer_id: customer.id,
        delivery_area_id: customerData.delivery_area_id,
        payment_method: paymentMethod,
        notes: orderNotes || null,
        items: orderItems
      };

      const order = await trpc.createOrder.mutate(orderInput);
      
      // Clear cart and close checkout
      setCart([]);
      setIsCheckoutOpen(false);
      
      alert(`Order created successfully! Order ID: ${order.id}`);
    } catch (error) {
      console.error('Failed to create order:', error);
      alert('Failed to create order. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const activeCategories = categories.filter((category: Category) => category.is_active);
  const activeProducts = products.filter((product: Product) => product.is_active);

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b-2 border-orange-200">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="text-3xl">🍜</span>
              <h1 className="text-2xl font-bold text-orange-600">Mamagi</h1>
              <Badge variant="secondary" className="bg-orange-100 text-orange-700">Food Delivery</Badge>
            </div>
            <div className="flex items-center space-x-4">
              <Sheet open={isCartOpen} onOpenChange={setIsCartOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" className="relative border-orange-200 hover:bg-orange-50">
                    🛒 Cart ({cart.length})
                    {cart.length > 0 && (
                      <Badge className="ml-2 bg-orange-500 hover:bg-orange-600">
                        ${getTotalAmount().toFixed(2)}
                      </Badge>
                    )}
                  </Button>
                </SheetTrigger>
                <SheetContent>
                  <SheetHeader>
                    <SheetTitle>Your Cart</SheetTitle>
                    <SheetDescription>Review your order before checkout</SheetDescription>
                  </SheetHeader>
                  <div className="mt-4 space-y-4">
                    {cart.length === 0 ? (
                      <p className="text-gray-500 text-center py-8">Your cart is empty</p>
                    ) : (
                      <>
                        {cart.map((item: CartItem, index: number) => (
                          <Card key={index}>
                            <CardContent className="p-3">
                              <div className="flex justify-between items-start">
                                <div className="flex-1">
                                  <h4 className="font-semibold">{item.product.name}</h4>
                                  {item.variation && (
                                    <p className="text-sm text-gray-600">Size: {item.variation.name}</p>
                                  )}
                                  {item.addons.length > 0 && (
                                    <div className="text-sm text-gray-600">
                                      Add-ons: {item.addons.map(addon => `${addon.addon.name} (${addon.quantity})`).join(', ')}
                                    </div>
                                  )}
                                  <p className="text-sm">Quantity: {item.quantity}</p>
                                  <p className="font-semibold text-orange-600">${item.totalPrice.toFixed(2)}</p>
                                </div>
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => removeFromCart(index)}
                                  className="text-red-600 hover:bg-red-50"
                                >
                                  Remove
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                        <Separator />
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span>Subtotal:</span>
                            <span>${getTotalAmount().toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Delivery Fee:</span>
                            <span>${getDeliveryFee().toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between font-bold">
                            <span>Total:</span>
                            <span>${(getTotalAmount() + getDeliveryFee()).toFixed(2)}</span>
                          </div>
                        </div>
                        <Button 
                          className="w-full bg-orange-500 hover:bg-orange-600" 
                          onClick={() => setIsCheckoutOpen(true)}
                          disabled={cart.length === 0}
                        >
                          Proceed to Checkout
                        </Button>
                      </>
                    )}
                  </div>
                </SheetContent>
              </Sheet>
              <Button variant="ghost" onClick={onSwitchToAdmin} className="text-sm">
                Admin Panel
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        {activeCategories.length === 0 && activeProducts.length === 0 && (
          <section className="text-center py-16">
            <div className="space-y-4">
              <div className="text-6xl food-emoji">🍜</div>
              <h2 className="text-3xl font-bold text-gray-800">Welcome to Mamagi</h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Your favorite food delivery service is getting ready! 
                Our delicious menu will be available soon. Stay tuned for amazing dishes!
              </p>
              <div className="flex justify-center space-x-4 text-4xl">
                <span className="food-emoji">🍕</span>
                <span className="food-emoji" style={{ animationDelay: '0.5s' }}>🍔</span>
                <span className="food-emoji" style={{ animationDelay: '1s' }}>🍜</span>
                <span className="food-emoji" style={{ animationDelay: '1.5s' }}>🥗</span>
                <span className="food-emoji" style={{ animationDelay: '2s' }}>🍰</span>
              </div>
            </div>
          </section>
        )}

        {/* Categories */}
        {activeCategories.length > 0 && (
          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4 text-gray-800">Categories</h2>
            <div className="flex flex-wrap gap-2">
              <Button
                variant={selectedCategory === null ? "default" : "outline"}
                onClick={() => setSelectedCategory(null)}
                className={selectedCategory === null ? "bg-orange-500 hover:bg-orange-600" : "border-orange-200 hover:bg-orange-50"}
              >
                All Items
              </Button>
              {activeCategories.map((category: Category) => (
                <Button
                  key={category.id}
                  variant={selectedCategory === category.id ? "default" : "outline"}
                  onClick={() => setSelectedCategory(category.id)}
                  className={selectedCategory === category.id ? "bg-orange-500 hover:bg-orange-600" : "border-orange-200 hover:bg-orange-50"}
                >
                  {category.name}
                </Button>
              ))}
            </div>
          </section>
        )}

        {/* Products */}
        {(activeCategories.length > 0 || activeProducts.length > 0) && (
          <section>
            <h2 className="text-2xl font-bold mb-4 text-gray-800">
              {selectedCategory 
                ? `${activeCategories.find(cat => cat.id === selectedCategory)?.name} Menu`
                : 'Our Menu'
              }
            </h2>
            {activeProducts.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-4xl mb-4">🍽️</div>
                <p className="text-gray-500 text-lg">No products available in this category</p>
                <p className="text-gray-400 text-sm mt-2">Check back soon for delicious options!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {activeProducts.map((product: Product) => (
                  <ProductCard 
                    key={product.id} 
                    product={product} 
                    onAddToCart={addToCart}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Checkout Dialog */}
      <Sheet open={isCheckoutOpen} onOpenChange={setIsCheckoutOpen}>
        <SheetContent className="w-full sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>Checkout</SheetTitle>
            <SheetDescription>Complete your order details</SheetDescription>
          </SheetHeader>
          <div className="mt-4 space-y-4">
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  value={customerData.name}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setCustomerData((prev: CreateCustomerInput) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Enter your full name"
                  required
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone Number *</Label>
                <Input
                  id="phone"
                  value={customerData.phone}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setCustomerData((prev: CreateCustomerInput) => ({ ...prev, phone: e.target.value }))
                  }
                  placeholder="Enter your phone number"
                  required
                />
              </div>
              <div>
                <Label htmlFor="email">Email (Optional)</Label>
                <Input
                  id="email"
                  type="email"
                  value={customerData.email || ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setCustomerData((prev: CreateCustomerInput) => ({ 
                      ...prev, 
                      email: e.target.value || null 
                    }))
                  }
                  placeholder="Enter your email"
                />
              </div>
              <div>
                <Label htmlFor="address">Delivery Address *</Label>
                <Textarea
                  id="address"
                  value={customerData.address}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setCustomerData((prev: CreateCustomerInput) => ({ ...prev, address: e.target.value }))
                  }
                  placeholder="Enter your full address"
                  required
                />
              </div>
              <div>
                <Label htmlFor="delivery-area">Delivery Area *</Label>
                <Select 
                  value={customerData.delivery_area_id.toString()} 
                  onValueChange={(value: string) =>
                    setCustomerData((prev: CreateCustomerInput) => ({ ...prev, delivery_area_id: parseInt(value) }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select delivery area" />
                  </SelectTrigger>
                  <SelectContent>
                    {deliveryAreas.map((area: DeliveryArea) => (
                      <SelectItem key={area.id} value={area.id.toString()}>
                        {area.name} (+${area.delivery_fee.toFixed(2)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="notes">Order Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  value={orderNotes}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setOrderNotes(e.target.value)}
                  placeholder="Any special instructions..."
                />
              </div>
              <div>
                <Label>Payment Method</Label>
                <RadioGroup 
                  value={paymentMethod} 
                  onValueChange={(value: string) => setPaymentMethod(value as 'cod' | 'bank_transfer')}
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="cod" id="cod" />
                    <Label htmlFor="cod">Cash on Delivery</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="bank_transfer" id="bank_transfer" />
                    <Label htmlFor="bank_transfer">Bank Transfer</Label>
                  </div>
                </RadioGroup>
              </div>
            </div>
            <Separator />
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>${getTotalAmount().toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery Fee:</span>
                <span>${getDeliveryFee().toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold">
                <span>Total:</span>
                <span>${(getTotalAmount() + getDeliveryFee()).toFixed(2)}</span>
              </div>
            </div>
            <Button 
              className="w-full bg-orange-500 hover:bg-orange-600" 
              onClick={handleCheckout}
              disabled={isLoading || cart.length === 0}
            >
              {isLoading ? 'Processing...' : 'Place Order'}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

interface ProductCardProps {
  product: Product;
  onAddToCart: (
    product: Product, 
    variation: ProductVariation | null, 
    addons: Array<{ addon: Addon; quantity: number }>, 
    quantity: number
  ) => void;
}

function ProductCard({ product, onAddToCart }: ProductCardProps) {
  const [variations, setVariations] = useState<ProductVariation[]>([]);
  const [addons, setAddons] = useState<Addon[]>([]);
  const [selectedVariation, setSelectedVariation] = useState<ProductVariation | null>(null);
  const [selectedAddons, setSelectedAddons] = useState<Array<{ addon: Addon; quantity: number }>>([]);
  const [quantity, setQuantity] = useState(1);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const loadProductDetails = useCallback(async () => {
    try {
      const [variationsResult, addonsResult] = await Promise.all([
        trpc.getProductVariations.query({ productId: product.id }),
        trpc.getProductAddons.query({ productId: product.id })
      ]);
      
      const activeVariations = variationsResult.filter((v: ProductVariation) => v.is_active);
      const activeAddons = addonsResult.filter((a: Addon) => a.is_active);
      
      setVariations(activeVariations);
      setAddons(activeAddons);
      
      // Set default variation if available
      if (activeVariations.length > 0) {
        setSelectedVariation(activeVariations[0]);
      }
    } catch (error) {
      console.error('Failed to load product details:', error);
    }
  }, [product.id]);

  useEffect(() => {
    loadProductDetails();
  }, [loadProductDetails]);

  const handleAddToCart = () => {
    onAddToCart(product, selectedVariation, selectedAddons, quantity);
    setIsDialogOpen(false);
    setQuantity(1);
    setSelectedAddons([]);
  };

  const updateAddonQuantity = (addon: Addon, newQuantity: number) => {
    setSelectedAddons((prev: Array<{ addon: Addon; quantity: number }>) => {
      const existing = prev.find(item => item.addon.id === addon.id);
      if (existing) {
        if (newQuantity === 0) {
          return prev.filter(item => item.addon.id !== addon.id);
        }
        return prev.map(item => 
          item.addon.id === addon.id ? { ...item, quantity: newQuantity } : item
        );
      } else if (newQuantity > 0) {
        return [...prev, { addon, quantity: newQuantity }];
      }
      return prev;
    });
  };

  const calculatePrice = () => {
    const basePrice = selectedVariation 
      ? product.base_price + selectedVariation.price_modifier 
      : product.base_price;
    const addonsPrice = selectedAddons.reduce((sum, item) => sum + (item.addon.price * item.quantity), 0);
    return (basePrice + addonsPrice) * quantity;
  };

  return (
    <>
      <Card className="hover:shadow-lg transition-shadow cursor-pointer border-orange-100" onClick={() => setIsDialogOpen(true)}>
        <CardHeader>
          <CardTitle className="text-lg text-gray-800">{product.name}</CardTitle>
          {product.description && (
            <CardDescription>{product.description}</CardDescription>
          )}
        </CardHeader>
        <CardContent>
          <div className="flex justify-between items-center">
            <span className="text-xl font-bold text-orange-600">
              ${product.base_price.toFixed(2)}
            </span>
            <Badge variant="secondary" className="bg-orange-100 text-orange-700">
              Add to Cart
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Sheet open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{product.name}</SheetTitle>
            {product.description && (
              <SheetDescription>{product.description}</SheetDescription>
            )}
          </SheetHeader>
          
          <div className="mt-4 space-y-4">
            {/* Variations */}
            {variations.length > 0 && (
              <div>
                <Label className="text-base font-semibold">Size Options</Label>
                <RadioGroup 
                  value={selectedVariation?.id.toString() || ''} 
                  onValueChange={(value: string) => {
                    const variation = variations.find(v => v.id.toString() === value);
                    setSelectedVariation(variation || null);
                  }}
                  className="mt-2"
                >
                  {variations.map((variation: ProductVariation) => (
                    <div key={variation.id} className="flex items-center justify-between space-x-2">
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value={variation.id.toString()} id={variation.id.toString()} />
                        <Label htmlFor={variation.id.toString()}>{variation.name}</Label>
                      </div>
                      <span className="text-sm text-gray-600">
                        {variation.price_modifier > 0 && '+'}${variation.price_modifier.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </RadioGroup>
              </div>
            )}

            {/* Add-ons */}
            {addons.length > 0 && (
              <div>
                <Label className="text-base font-semibold">Add-ons</Label>
                <div className="mt-2 space-y-2">
                  {addons.map((addon: Addon) => {
                    const currentQuantity = selectedAddons.find(item => item.addon.id === addon.id)?.quantity || 0;
                    return (
                      <div key={addon.id} className="flex items-center justify-between">
                        <div className="flex-1">
                          <span className="font-medium">{addon.name}</span>
                          <span className="text-sm text-gray-600 ml-2">+${addon.price.toFixed(2)}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => updateAddonQuantity(addon, Math.max(0, currentQuantity - 1))}
                            disabled={currentQuantity === 0}
                          >
                            -
                          </Button>
                          <span className="w-8 text-center">{currentQuantity}</span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => updateAddonQuantity(addon, currentQuantity + 1)}
                          >
                            +
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div>
              <Label htmlFor="quantity" className="text-base font-semibold">Quantity</Label>
              <div className="flex items-center space-x-2 mt-2">
                <Button
                  variant="outline"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity === 1}
                >
                  -
                </Button>
                <Input
                  id="quantity"
                  type="number"
                  value={quantity}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => 
                    setQuantity(Math.max(1, parseInt(e.target.value) || 1))
                  }
                  min="1"
                  className="w-20 text-center"
                />
                <Button
                  variant="outline"
                  onClick={() => setQuantity(quantity + 1)}
                >
                  +
                </Button>
              </div>
            </div>

            <Separator />
            
            <div className="flex justify-between items-center">
              <span className="text-lg font-semibold">Total: ${calculatePrice().toFixed(2)}</span>
              <Button 
                className="bg-orange-500 hover:bg-orange-600"
                onClick={handleAddToCart}
              >
                Add to Cart
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

export default CustomerApp;