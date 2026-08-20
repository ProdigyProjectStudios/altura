import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { CreditCard, Shield, Lock, Calendar, MapPin } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface PaymentFormProps {
  bookingDetails: {
    roomType: string;
    checkIn: string;
    checkOut: string;
    guests: number;
    nights: number;
    roomPrice: number;
    totalPrice: number;
  };
  onPaymentComplete: (paymentData: any) => void;
}

export default function PaymentForm({ bookingDetails, onPaymentComplete }: PaymentFormProps) {
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);

    // Simulate payment processing
    await new Promise(resolve => setTimeout(resolve, 2000));

    const paymentData = {
      transactionId: `TX-${Date.now()}`,
      amount: bookingDetails.totalPrice,
      method: paymentMethod,
      status: "completed",
      timestamp: new Date().toISOString(),
    };

    toast({
      title: "Payment Successful",
      description: `Payment of €${bookingDetails.totalPrice} has been processed successfully.`,
    });

    onPaymentComplete(paymentData);
    setIsProcessing(false);
  };

  const taxAmount = Math.round(bookingDetails.totalPrice * 0.1);
  const subtotal = bookingDetails.totalPrice - taxAmount;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Booking Summary */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-foreground flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Booking Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Room Type</span>
              <span className="text-foreground capitalize font-medium">{bookingDetails.roomType}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Check-in</span>
              <span className="text-foreground">{new Date(bookingDetails.checkIn).toLocaleDateString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Check-out</span>
              <span className="text-foreground">{new Date(bookingDetails.checkOut).toLocaleDateString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Guests</span>
              <span className="text-foreground">{bookingDetails.guests} guests</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Duration</span>
              <span className="text-foreground">{bookingDetails.nights} night{bookingDetails.nights > 1 ? 's' : ''}</span>
            </div>
          </div>

          <Separator className="bg-border" />

          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Room Rate ({bookingDetails.nights} nights)</span>
              <span className="text-foreground">€{subtotal}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Taxes & Fees</span>
              <span className="text-foreground">€{taxAmount}</span>
            </div>
            <Separator className="bg-border" />
            <div className="flex justify-between text-lg font-semibold">
              <span className="text-foreground">Total</span>
              <span className="text-luxury-gold">€{bookingDetails.totalPrice}</span>
            </div>
          </div>

          <div className="bg-muted/50 rounded-lg p-4 border border-border">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-4 h-4 text-green-500" />
              <span className="text-sm font-medium text-foreground">Free Cancellation</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Cancel up to 24 hours before check-in for a full refund
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Payment Form */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-foreground flex items-center gap-2">
            <CreditCard className="w-5 h-5" />
            Payment Details
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePayment} className="space-y-6">
            {/* Payment Method Selection */}
            <div className="space-y-3">
              <Label className="text-foreground">Payment Method</Label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'card', label: 'Credit Card', icon: '💳' },
                  { id: 'paypal', label: 'PayPal', icon: '🅿️' },
                  { id: 'apple', label: 'Apple Pay', icon: '🍎' },
                ].map((method) => (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setPaymentMethod(method.id)}
                    className={`p-3 rounded-lg border text-center transition-colors ${
                      paymentMethod === method.id
                        ? 'border-luxury-gold bg-luxury-gold/10'
                        : 'border-border hover:border-luxury-gold/50'
                    }`}
                  >
                    <div className="text-2xl mb-1">{method.icon}</div>
                    <div className="text-xs text-foreground">{method.label}</div>
                  </button>
                ))}
              </div>
            </div>

            {paymentMethod === 'card' && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="cardNumber" className="text-foreground">Card Number</Label>
                  <Input
                    id="cardNumber"
                    placeholder="1234 5678 9012 3456"
                    className="bg-background border-border"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="expiry" className="text-foreground">Expiry Date</Label>
                    <Input
                      id="expiry"
                      placeholder="MM/YY"
                      className="bg-background border-border"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cvv" className="text-foreground">CVV</Label>
                    <Input
                      id="cvv"
                      placeholder="123"
                      className="bg-background border-border"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="cardName" className="text-foreground">Cardholder Name</Label>
                  <Input
                    id="cardName"
                    placeholder="John Doe"
                    className="bg-background border-border"
                    required
                  />
                </div>
              </>
            )}

            {paymentMethod === 'paypal' && (
              <div className="bg-muted/50 rounded-lg p-6 border border-border text-center">
                <div className="text-4xl mb-3">🅿️</div>
                <p className="text-foreground font-medium mb-2">PayPal Payment</p>
                <p className="text-sm text-muted-foreground">
                  You will be redirected to PayPal to complete your payment
                </p>
              </div>
            )}

            {paymentMethod === 'apple' && (
              <div className="bg-muted/50 rounded-lg p-6 border border-border text-center">
                <div className="text-4xl mb-3">🍎</div>
                <p className="text-foreground font-medium mb-2">Apple Pay</p>
                <p className="text-sm text-muted-foreground">
                  Use Touch ID or Face ID to complete your payment
                </p>
              </div>
            )}

            <div className="bg-muted/50 rounded-lg p-4 border border-border">
              <div className="flex items-center gap-2 mb-2">
                <Lock className="w-4 h-4 text-green-500" />
                <span className="text-sm font-medium text-foreground">Secure Payment</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Your payment information is encrypted and secure. We never store your payment details.
              </p>
            </div>

            <Button 
              type="submit" 
              className="w-full bg-luxury-gold text-black hover:bg-luxury-gold/90 h-12 text-lg font-medium"
              disabled={isProcessing}
            >
              {isProcessing ? "Processing Payment..." : `Pay €${bookingDetails.totalPrice}`}
            </Button>

            <div className="text-center">
              <p className="text-xs text-muted-foreground">
                By completing this purchase you agree to our Terms of Service and Privacy Policy
              </p>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}