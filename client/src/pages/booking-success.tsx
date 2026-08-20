import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { CheckCircle, Calendar, MapPin } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BRAND_CONFIG } from '@shared/branding';
import type { Booking } from '@shared/schema';
import { SEOHead, seoConfigs } from "@/components/seo-head";

export default function BookingSuccess() {
  const [bookingData, setBookingData] = useState<Booking | null>(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const bookingId = new URLSearchParams(window.location.search).get("id");
    if (!bookingId) {
      setLoadError("We couldn't find a reservation reference. Please start your request from the booking form.");
      return;
    }

    fetch(`/api/bookings/${encodeURIComponent(bookingId)}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("Reservation not found");
        return response.json() as Promise<Booking>;
      })
      .then(setBookingData)
      .catch(() => setLoadError("We couldn't load that reservation. Please contact the concierge if you need assistance."));
  }, []);

  return (
    <div className="min-h-screen bg-black text-white">
      <SEOHead {...seoConfigs.booking} />
      {/* Header */}
      <header className="border-b border-white/10">
        <div className="container mx-auto px-4 py-6">
          <Link href="/" className="text-2xl font-light text-luxury-gold">
            {BRAND_CONFIG.name}
          </Link>
        </div>
      </header>

      <div className="container mx-auto px-4 py-12 max-w-3xl">
        {/* Success Message */}
        <div className="text-center mb-12">
          <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-green-500" />
          </div>
          <h1 className="text-4xl font-light mb-4">
            {bookingData ? "Reservation Request Received" : "Reservation Request"}
          </h1>
          <p className="text-xl text-white/70 mb-2">
            Thank you for choosing {BRAND_CONFIG.name}
          </p>
          <p className="text-white/60">
            {bookingData
              ? "Your request has been saved. Our concierge will review availability and contact you with the next steps."
              : "We’ll help you get back to a reservation request."}
          </p>
        </div>

        {/* Booking Details */}
        {bookingData ? (
          <Card className="bg-white/5 backdrop-blur-sm border-white/10 mb-8">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Reservation Details
              </CardTitle>
              <CardDescription className="text-white/60">
                Reservation reference: {bookingData.id}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-white font-medium mb-2">Stay Details</h3>
                    <div className="space-y-2 text-white/80">
                      <div className="flex justify-between">
                        <span>Check-in:</span>
                        <span>{new Date(bookingData.checkIn).toLocaleDateString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Check-out:</span>
                        <span>{new Date(bookingData.checkOut).toLocaleDateString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Room Type:</span>
                        <span>{bookingData.roomType}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Guests:</span>
                        <span>{bookingData.guestCount ?? 1}</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <h3 className="text-white font-medium mb-2">Request Summary</h3>
                    <div className="space-y-2 text-white/80">
                      <div className="flex justify-between">
                        <span>Estimated total:</span>
                        <span className="text-luxury-gold font-semibold">
                          {BRAND_CONFIG.currency}{bookingData.totalPrice ?? "—"}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Reservation status:</span>
                        <span className="capitalize">{bookingData.status ?? "pending"}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Hotel Information */}
              <div className="border-t border-white/20 pt-6">
                <h3 className="text-white font-medium mb-3 flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  Hotel Information
                </h3>
                <div className="grid md:grid-cols-2 gap-6 text-white/80">
                  <div>
                    <p className="font-medium text-white">{BRAND_CONFIG.name}</p>
                    <p>{BRAND_CONFIG.address}</p>
                    <p className="mt-2">{BRAND_CONFIG.phone}</p>
                    <p>{BRAND_CONFIG.email}</p>
                  </div>
                  <div>
                    <p><strong>Check-in:</strong> {BRAND_CONFIG.checkInTime}</p>
                    <p><strong>Check-out:</strong> {BRAND_CONFIG.checkOutTime}</p>
                    <p className="mt-2 text-sm">
                      Free cancellation up to 24 hours before arrival
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="bg-white/5 backdrop-blur-sm border-white/10 mb-8">
            <CardContent className="p-6 text-center text-white/70">
              {loadError || "Loading your reservation details…"}
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button 
            asChild
            className="bg-luxury-gold text-black hover:bg-luxury-gold/90"
          >
            <Link href="/guest-login">View My Bookings</Link>
          </Button>
          <Button 
            asChild
            variant="outline"
            className="border-white/30 text-white hover:bg-white/10"
          >
            <Link href="/">Back to Home</Link>
          </Button>
        </div>

        {/* Additional Information */}
        <div className="mt-12 text-center text-white/60">
          <p className="mb-2">
            Questions about your booking? Contact us at {BRAND_CONFIG.phone}
          </p>
          <p className="text-sm">Reservation requests are reviewed by the concierge team before confirmation.</p>
        </div>
      </div>
    </div>
  );
}