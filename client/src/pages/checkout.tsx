import { useStripe, Elements, PaymentElement, useElements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { useEffect, useState } from 'react';
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BRAND_CONFIG } from '@shared/branding';

// Make sure to call `loadStripe` outside of a component's render to avoid
// recreating the `Stripe` object on every render.
const stripePublishableKey = import.meta.env.VITE_STRIPE_PUBLIC_KEY;
const stripePromise = stripePublishableKey ? loadStripe(stripePublishableKey) : null;

interface CheckoutFormProps {
  bookingData: any;
  onSuccess: () => void;
}

const CheckoutForm = ({ bookingData, onSuccess }: CheckoutFormProps) => {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/booking-success`,
      },
    });

    if (error) {
      toast({
        title: "Payment Failed",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Payment Successful",
        description: "Your booking has been confirmed!",
      });
      onSuccess();
    }

    setIsProcessing(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg p-6">
        <PaymentElement 
          options={{
            layout: "tabs"
          }}
        />
      </div>
      
      <Button 
        type="submit" 
        disabled={!stripe || isProcessing}
        className="w-full bg-luxury-gold text-black hover:bg-luxury-gold/90 py-4 text-lg font-semibold"
      >
        {isProcessing ? "Processing..." : `Pay ${BRAND_CONFIG.currency}${bookingData?.totalAmount || 0}`}
      </Button>
    </form>
  );
};

export default function Checkout() {
  const [, setLocation] = useLocation();
  const [clientSecret, setClientSecret] = useState("");
  const [bookingData, setBookingData] = useState<any>(null);
  const { toast } = useToast();

  useEffect(() => {
    // Get booking data from sessionStorage
    const savedBookingData = sessionStorage.getItem('pendingBooking');
    if (!savedBookingData) {
      toast({
        title: "No Booking Found",
        description: "Please make a booking first.",
        variant: "destructive",
      });
      setLocation('/');
      return;
    }

    const booking = JSON.parse(savedBookingData);
    setBookingData(booking);

    // Create PaymentIntent
    apiRequest("/api/create-payment-intent", { 
      method: "POST",
      body: {
        amount: booking.totalAmount,
        bookingId: booking.id,
        currency: 'eur'
      }
    })
      .then((res) => res.json())
      .then((data) => {
        setClientSecret(data.clientSecret);
      })
      .catch((error) => {
        console.error('Payment setup error:', error);
        toast({
          title: "Payment Setup Failed",
          description: "Please try again or contact support.",
          variant: "destructive",
        });
      });
  }, []);

  const handlePaymentSuccess = () => {
    // Clear pending booking
    sessionStorage.removeItem('pendingBooking');
    // Redirect to success page
    setLocation('/booking-success');
  };

  if (!bookingData) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-6 h-6 border-2 border-luxury-gold border-t-transparent rounded-full mx-auto mb-3" />
          <p className="text-white/70">Loading booking details...</p>
        </div>
      </div>
    );
  }

  if (!clientSecret || !stripePublishableKey) {
    return (
      <div className="min-h-screen bg-black text-white">
        <div className="max-w-2xl mx-auto px-4 py-24 text-center">
          <h1 className="text-3xl font-light mb-4">Payment configuration unavailable</h1>
          <p className="text-white/70">
            This demo accepts reservation requests from the booking form. Please return there to submit your stay details.
          </p>
          <Button onClick={() => setLocation("/")} className="mt-8 bg-luxury-gold text-black hover:bg-luxury-gold/90">
            Return to reservations
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white py-12">
      <div className="container mx-auto px-4 max-w-2xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-light mb-2">Secure Payment</h1>
          <p className="text-white/70">Complete your luxury stay booking</p>
        </div>

        <div className="grid gap-8">
          {/* Booking Summary */}
          <Card className="bg-white/5 backdrop-blur-sm border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Booking Summary</CardTitle>
            </CardHeader>
            <CardContent className="text-white/80 space-y-3">
              <div className="flex justify-between">
                <span>Guest:</span>
                <span>{bookingData.firstName} {bookingData.lastName}</span>
              </div>
              <div className="flex justify-between">
                <span>Room Type:</span>
                <span>{bookingData.roomType}</span>
              </div>
              <div className="flex justify-between">
                <span>Check-in:</span>
                <span>{new Date(bookingData.checkIn).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Check-out:</span>
                <span>{new Date(bookingData.checkOut).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Guests:</span>
                <span>{bookingData.guests}</span>
              </div>
              <div className="border-t border-white/20 pt-3 mt-3">
                <div className="flex justify-between font-semibold text-luxury-gold text-lg">
                  <span>Total Amount:</span>
                  <span>{BRAND_CONFIG.currency}{bookingData.totalAmount}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payment Form */}
          <Card className="bg-white/5 backdrop-blur-sm border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Payment Details</CardTitle>
              <CardDescription className="text-white/60">
                Your payment is secured by Stripe
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Elements stripe={stripePromise} options={{ clientSecret }}>
                <CheckoutForm bookingData={bookingData} onSuccess={handlePaymentSuccess} />
              </Elements>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}