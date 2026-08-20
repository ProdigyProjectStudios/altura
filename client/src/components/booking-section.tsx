import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const bookingSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().min(1, "Phone number is required"),
  checkIn: z.string().min(1, "Check-in date is required"),
  checkOut: z.string().min(1, "Check-out date is required"),
  roomType: z.string().min(1, "Please select a room type"),
  guestCount: z.number().int().min(1, "At least 1 guest is required").default(1),
  specialRequests: z.string().optional()
}).refine((data) => new Date(data.checkOut) > new Date(data.checkIn), {
  message: "Check-out must be after check-in.",
  path: ["checkOut"]
});

type BookingFormData = z.infer<typeof bookingSchema>;

export default function BookingSection() {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [, setLocation] = useLocation();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors }
  } = useForm<BookingFormData>({
    resolver: zodResolver(bookingSchema)
  });

  const createBooking = useMutation({
    mutationFn: async (data: BookingFormData) => {
      const response = await apiRequest("/api/bookings", {
        method: "POST",
        body: data
      });
      return response.json();
    },
    onError: (error) => {
      toast({
        title: "Booking Failed",
        description: "There was an error submitting your booking. Please try again.",
        variant: "destructive",
      });
      console.error("Booking error:", error);
    }
  });

  const onSubmit = async (data: BookingFormData) => {
    setIsSubmitting(true);
    try {
      const booking = await createBooking.mutateAsync(data);
      reset();
      toast({
        title: "Reservation request received",
        description: "Your request has been saved. Our concierge will review availability shortly.",
      });
      setLocation(`/booking-success?id=${encodeURIComponent(booking.id)}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const roomType = watch("roomType");
  const guestCount = watch("guestCount");
  const today = new Date().toISOString().split("T")[0];

  return (
    <section id="booking" className="py-20 bg-charcoal">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <img 
              src="https://images.unsplash.com/photo-1566073771259-6a8506099945?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=800&h=600" 
              alt="Hotel Lobby" 
              className="rounded-2xl shadow-lg w-full h-auto"
            />
          </div>
          <div>
            <div className="mb-8">
              <h2 className="text-4xl md:text-5xl font-light text-white mb-4">
                Reserve Your Elevated Experience
              </h2>
              <p className="text-xl text-gray-300 mb-4">
                Complete the form to inquire about availability or make a reservation.
              </p>
              <p className="text-gray-400">
                Our team will respond within 24 hours to confirm your booking details.
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="firstName" className="block text-white font-medium mb-2">
                    First Name
                  </Label>
                  <Input
                    id="firstName"
                    {...register("firstName")}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-luxury-gold focus:border-transparent transition-all duration-200"
                    placeholder="Enter your first name"
                  />
                  {errors.firstName && (
                    <p className="text-red-400 text-sm mt-1">{errors.firstName.message}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="lastName" className="block text-white font-medium mb-2">
                    Last Name
                  </Label>
                  <Input
                    id="lastName"
                    {...register("lastName")}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-luxury-gold focus:border-transparent transition-all duration-200"
                    placeholder="Enter your last name"
                  />
                  {errors.lastName && (
                    <p className="text-red-400 text-sm mt-1">{errors.lastName.message}</p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="email" className="block text-white font-medium mb-2">
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  {...register("email")}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-luxury-gold focus:border-transparent transition-all duration-200"
                  placeholder="Enter your email address"
                />
                {errors.email && (
                  <p className="text-red-400 text-sm mt-1">{errors.email.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="phone" className="block text-white font-medium mb-2">
                  Phone
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  {...register("phone")}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-luxury-gold focus:border-transparent transition-all duration-200"
                  placeholder="Enter your phone number"
                />
                {errors.phone && (
                  <p className="text-red-400 text-sm mt-1">{errors.phone.message}</p>
                )}
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="checkIn" className="block text-white font-medium mb-2">
                    Check In
                  </Label>
                  <Input
                    id="checkIn"
                    type="date"
                    min={today}
                    {...register("checkIn")}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-luxury-gold focus:border-transparent transition-all duration-200"
                  />
                  {errors.checkIn && (
                    <p className="text-red-400 text-sm mt-1">{errors.checkIn.message}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="checkOut" className="block text-white font-medium mb-2">
                    Check Out
                  </Label>
                  <Input
                    id="checkOut"
                    type="date"
                    min={watch("checkIn") || today}
                    {...register("checkOut")}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-luxury-gold focus:border-transparent transition-all duration-200"
                  />
                  {errors.checkOut && (
                    <p className="text-red-400 text-sm mt-1">{errors.checkOut.message}</p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="roomType" className="block text-white font-medium mb-2">
                  Room Type
                </Label>
                <Select onValueChange={(value) => setValue("roomType", value)} value={roomType}>
                  <SelectTrigger className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-luxury-gold focus:border-transparent transition-all duration-200">
                    <SelectValue placeholder="Select room type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="standard">Standard Room</SelectItem>
                    <SelectItem value="suite">Luxury Suite</SelectItem>
                    <SelectItem value="penthouse">Penthouse</SelectItem>
                  </SelectContent>
                </Select>
                {errors.roomType && (
                  <p className="text-red-400 text-sm mt-1">{errors.roomType.message}</p>
                )}
              </div>
              <div>
                <Label htmlFor="guestCount" className="block text-white font-medium mb-2">
                  Guests
                </Label>
                <Select
                  onValueChange={(value) => setValue("guestCount", Number(value))}
                  value={String(guestCount || 1)}
                >
                  <SelectTrigger id="guestCount" className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-luxury-gold focus:border-transparent transition-all duration-200">
                    <SelectValue placeholder="Number of guests" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 guest</SelectItem>
                    <SelectItem value="2">2 guests</SelectItem>
                    <SelectItem value="3">3 guests</SelectItem>
                    <SelectItem value="4">4 guests</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="specialRequests" className="block text-white font-medium mb-2">
                  Special Requests
                </Label>
                <Textarea
                  id="specialRequests"
                  {...register("specialRequests")}
                  rows={4}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-luxury-gold focus:border-transparent transition-all duration-200"
                  placeholder="Any special requests or preferences..."
                />
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-luxury-gold text-white py-4 text-lg font-medium rounded-lg hover:bg-yellow-600 transition-colors duration-200 disabled:opacity-50"
              >
                {isSubmitting ? "Saving your request..." : "Request Your Stay"}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
