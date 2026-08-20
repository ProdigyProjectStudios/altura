import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Calendar, 
  MapPin, 
  Phone, 
  Mail, 
  User, 
  Clock, 
  LogOut, 
  ArrowLeft,
  Home,
  BookOpen,
  Settings,
  HelpCircle,
  CreditCard,
  Bell,
  Star,
  TrendingUp,
  Award
} from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import type { Booking } from "@shared/schema";
import LoyaltyProgram from "@/components/loyalty-program";
import { PageLoad } from "@/components/animated";

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("overview");
  const { toast } = useToast();

  // Check authentication and get user email
  useEffect(() => {
    const isAuthenticated = localStorage.getItem("guestAuth") === "true";
    
    if (!isAuthenticated) {
      setLocation("/guest-login");
    }
  }, [setLocation]);

  const handleLogout = () => {
    localStorage.removeItem("guestAuth");
    localStorage.removeItem("guestUser");
    toast({
      title: "Logged Out",
      description: "You have been successfully logged out.",
    });
    setLocation("/guest-login");
  };

  // Get current guest user
  const guestUser = JSON.parse(localStorage.getItem("guestUser") || "{}");

  // If not authenticated, don't render anything (will redirect)
  if (localStorage.getItem("guestAuth") !== "true") {
    return null;
  }

  // Get all bookings for this user
  const { data: bookings = [], isLoading } = useQuery<Booking[]>({
    queryKey: ['/api/bookings', guestUser.email],
    queryFn: async () => {
      const response = await fetch(`/api/bookings`);
      const allBookings = await response.json();
      // Ensure we have an array before filtering
      const bookingsArray = Array.isArray(allBookings) ? allBookings : [];
      // Filter by email (in real app, this would be server-side with auth)
      return bookingsArray.filter((booking: Booking) => 
        booking.email.toLowerCase() === guestUser.email?.toLowerCase()
      );
    },
    enabled: !!guestUser.email,
  });

  // Safe array operations for bookings
  const safeBookings = Array.isArray(bookings) ? bookings : [];
  const upcomingBookings = safeBookings.filter(booking => new Date(booking.checkIn) > new Date());
  const currentBookings = safeBookings.filter(booking => {
    const checkIn = new Date(booking.checkIn);
    const checkOut = new Date(booking.checkOut);
    const now = new Date();
    return checkIn <= now && checkOut >= now;
  });
  const pastBookings = safeBookings.filter(booking => new Date(booking.checkOut) < new Date());

  return (
    <PageLoad className="min-h-screen bg-background text-foreground">
      {/* Navigation Header - Mobile Optimized */}
      <div className="sticky top-0 z-10 bg-background border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Button 
              variant="ghost" 
              onClick={() => setLocation('/')}
              className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </Button>
            
            <div className="flex items-center gap-4">
              <Button 
                variant="outline"
                onClick={handleLogout} 
                className="border-border hover:bg-muted"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8 py-4 sm:py-8">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">Guest Dashboard</h1>
          <p className="text-muted-foreground">
            Manage your reservations and account settings
          </p>
        </div>

        {/* Main Dashboard with Tabs Navigation */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 lg:grid-cols-5 bg-muted/50">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">Overview</span>
            </TabsTrigger>
            <TabsTrigger value="bookings" className="flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              <span className="hidden sm:inline">My Bookings</span>
            </TabsTrigger>
            <TabsTrigger value="rewards" className="flex items-center gap-2">
              <Award className="w-4 h-4" />
              <span className="hidden sm:inline">Rewards</span>
            </TabsTrigger>
            <TabsTrigger value="profile" className="flex items-center gap-2">
              <User className="w-4 h-4" />
              <span className="hidden sm:inline">Profile</span>
            </TabsTrigger>
            <TabsTrigger value="support" className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4" />
              <span className="hidden sm:inline">Support</span>
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="bg-card border-border">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Bookings</p>
                      <p className="text-2xl font-bold text-foreground">{bookings.length}</p>
                    </div>
                    <BookOpen className="w-8 h-8 text-luxury-gold" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-card border-border">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Upcoming</p>
                      <p className="text-2xl font-bold text-foreground">{upcomingBookings.length}</p>
                    </div>
                    <Calendar className="w-8 h-8 text-luxury-gold" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-card border-border">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Current Stay</p>
                      <p className="text-2xl font-bold text-foreground">{currentBookings.length}</p>
                    </div>
                    <Clock className="w-8 h-8 text-luxury-gold" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-card border-border">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Completed</p>
                      <p className="text-2xl font-bold text-foreground">{pastBookings.length}</p>
                    </div>
                    <Star className="w-8 h-8 text-luxury-gold" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-foreground flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Recent Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                {bookings.length > 0 ? (
                  <div className="space-y-4">
                    {bookings.slice(0, 3).map((booking) => (
                      <div key={booking.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-luxury-gold/20 flex items-center justify-center">
                            <Calendar className="w-5 h-5 text-luxury-gold" />
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{booking.roomType} Room</p>
                            <p className="text-sm text-muted-foreground">
                              {new Date(booking.checkIn).toLocaleDateString()} - {new Date(booking.checkOut).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <Badge 
                          variant={booking.status === 'confirmed' ? 'default' : 'secondary'}
                          className={booking.status === 'confirmed' ? 'bg-green-500' : ''}
                        >
                          {booking.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground mb-4">No bookings yet</p>
                    <Link href="/#booking">
                      <Button className="bg-luxury-gold text-black hover:bg-luxury-gold/90">
                        Make Your First Reservation
                      </Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* My Bookings Tab */}
          <TabsContent value="bookings" className="space-y-6">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-foreground flex items-center gap-2">
                  <BookOpen className="w-5 h-5" />
                  My Reservations
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">Loading your bookings...</p>
                  </div>
                ) : bookings.length === 0 ? (
                  <div className="text-center py-8">
                    <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground mb-2">No bookings found</p>
                    <p className="text-sm text-muted-foreground mb-4">
                      You haven't made any reservations yet
                    </p>
                    <Link href="/#booking">
                      <Button className="bg-luxury-gold text-black hover:bg-luxury-gold/90">
                        Make a Reservation
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="grid gap-6">
                    {bookings.map((booking) => {
                      const checkIn = new Date(booking.checkIn);
                      const checkOut = new Date(booking.checkOut);
                      const days = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
                      const isUpcoming = checkIn > new Date();
                      const isCurrent = checkIn <= new Date() && checkOut >= new Date();

                      return (
                        <Card key={booking.id} className="bg-card border-border">
                          <CardHeader>
                            <div className="flex items-center justify-between">
                              <CardTitle className="text-foreground capitalize">
                                {booking.roomType} Room
                              </CardTitle>
                              <Badge 
                                variant={booking.status === 'confirmed' ? 'default' : 'secondary'}
                                className={booking.status === 'confirmed' ? 'bg-green-500' : ''}
                              >
                                {booking.status}
                              </Badge>
                            </div>
                          </CardHeader>
                          <CardContent>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                              <div>
                                <div className="flex items-center gap-2 mb-2">
                                  <Calendar className="w-4 h-4 text-luxury-gold" />
                                  <p className="font-medium text-foreground">Check-in</p>
                                </div>
                                <p className="text-muted-foreground">{checkIn.toLocaleDateString()}</p>
                                <p className="text-sm text-muted-foreground">
                                  {isUpcoming ? 'Upcoming' : isCurrent ? 'Current stay' : 'Past'}
                                </p>
                              </div>

                              <div>
                                <div className="flex items-center gap-2 mb-2">
                                  <Clock className="w-4 h-4 text-luxury-gold" />
                                  <p className="font-medium text-foreground">Check-out</p>
                                </div>
                                <p className="text-muted-foreground">{checkOut.toLocaleDateString()}</p>
                                <p className="text-sm text-muted-foreground">
                                  {days} night{days > 1 ? 's' : ''}
                                </p>
                              </div>

                              <div>
                                <div className="flex items-center gap-2 mb-2">
                                  <MapPin className="w-4 h-4 text-luxury-gold" />
                                  <p className="font-medium text-foreground">Room</p>
                                </div>
                                <p className="text-muted-foreground capitalize">{booking.roomType}</p>
                                <p className="text-sm text-muted-foreground">{booking.guestCount || 1} guest{(booking.guestCount || 1) > 1 ? 's' : ''}</p>
                              </div>
                            </div>

                            <div className="mt-6 pt-4 border-t border-border">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                  <div className="flex items-center gap-2 mb-2">
                                    <Mail className="w-4 h-4 text-luxury-gold" />
                                    <p className="font-medium text-foreground">Contact</p>
                                  </div>
                                  <p className="text-muted-foreground text-sm">{booking.email}</p>
                                  <p className="text-muted-foreground text-sm">{booking.phone}</p>
                                </div>

                                {booking.specialRequests && (
                                  <div>
                                    <p className="font-medium text-foreground mb-2">Special Requests</p>
                                    <p className="text-sm text-muted-foreground bg-background rounded p-3 border border-border">
                                      {booking.specialRequests}
                                    </p>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="mt-4 pt-4 border-t border-border flex justify-between items-center">
                              <p className="text-xs text-muted-foreground">
                                Booked on {booking.createdAt ? new Date(booking.createdAt).toLocaleDateString() : 'Unknown'}
                              </p>
                              {booking.status === 'confirmed' && isUpcoming && (
                                <p className="text-sm text-green-500 font-medium">
                                  ✓ Confirmed Reservation
                                </p>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Rewards Tab */}
          <TabsContent value="rewards" className="space-y-6">
            <LoyaltyProgram />
          </TabsContent>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-6">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-foreground flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Account Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <Label className="text-foreground">First Name</Label>
                    <Input 
                      value={guestUser.firstName || ''} 
                      disabled
                      className="bg-background border-border mt-2"
                    />
                  </div>
                  <div>
                    <Label className="text-foreground">Last Name</Label>
                    <Input 
                      value={guestUser.lastName || ''} 
                      disabled
                      className="bg-background border-border mt-2"
                    />
                  </div>
                  <div>
                    <Label className="text-foreground">Email</Label>
                    <Input 
                      value={guestUser.email || ''} 
                      disabled
                      className="bg-background border-border mt-2"
                    />
                  </div>
                  <div>
                    <Label className="text-foreground">Phone</Label>
                    <Input 
                      value={guestUser.phone || ''} 
                      disabled
                      className="bg-background border-border mt-2"
                    />
                  </div>
                </div>

                <div className="mt-6 p-4 bg-muted/50 rounded-lg border border-border">
                  <div className="flex items-center gap-2 mb-2">
                    <Settings className="w-4 h-4 text-luxury-gold" />
                    <p className="font-medium text-foreground">Account Settings</p>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    <strong>Note:</strong> Profile editing is currently disabled in demo mode. 
                    In a production environment, you would be able to update your information here.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-foreground flex items-center gap-2">
                  <Bell className="w-5 h-5" />
                  Notification Preferences
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-foreground">Booking Confirmations</p>
                      <p className="text-sm text-muted-foreground">Get notified when bookings are confirmed</p>
                    </div>
                    <Badge variant="default" className="bg-green-500">Enabled</Badge>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-foreground">Check-in Reminders</p>
                      <p className="text-sm text-muted-foreground">Receive reminders before your stay</p>
                    </div>
                    <Badge variant="default" className="bg-green-500">Enabled</Badge>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-foreground">Promotional Offers</p>
                      <p className="text-sm text-muted-foreground">Special deals and hotel promotions</p>
                    </div>
                    <Badge variant="secondary">Disabled</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Support Tab */}
          <TabsContent value="support" className="space-y-6">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-foreground flex items-center gap-2">
                  <HelpCircle className="w-5 h-5" />
                  Help & Support
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-medium text-foreground mb-4 flex items-center gap-2">
                      <Phone className="w-4 h-4 text-luxury-gold" />
                      Contact Hotel
                    </h4>
                    <div className="space-y-2">
                      <p className="text-muted-foreground text-sm">Phone: +1 (555) 123-4567</p>
                      <p className="text-muted-foreground text-sm">Email: info@alturastays.com</p>
                      <p className="text-muted-foreground text-sm">Available 24/7</p>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-medium text-foreground mb-4 flex items-center gap-2">
                      <Settings className="w-4 h-4 text-luxury-gold" />
                      Services
                    </h4>
                    <div className="space-y-1">
                      <p className="text-muted-foreground text-sm">• Modify or cancel reservations</p>
                      <p className="text-muted-foreground text-sm">• Special accommodation requests</p>
                      <p className="text-muted-foreground text-sm">• Concierge services</p>
                      <p className="text-muted-foreground text-sm">• Room service & amenities</p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-border">
                  <h4 className="font-medium text-foreground mb-4">Quick Actions</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <Button variant="outline" className="border-border hover:bg-muted">
                      <Mail className="w-4 h-4 mr-2" />
                      Contact Support
                    </Button>
                    <Button variant="outline" className="border-border hover:bg-muted">
                      <Calendar className="w-4 h-4 mr-2" />
                      Modify Booking
                    </Button>
                    <Button variant="outline" className="border-border hover:bg-muted">
                      <CreditCard className="w-4 h-4 mr-2" />
                      Payment Help
                    </Button>
                    <Link href="/#booking">
                      <Button className="bg-luxury-gold text-black hover:bg-luxury-gold/90 w-full">
                        <BookOpen className="w-4 h-4 mr-2" />
                        New Booking
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-foreground">Frequently Asked Questions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <p className="font-medium text-foreground mb-1">How do I modify my booking?</p>
                    <p className="text-sm text-muted-foreground">Contact our support team at least 24 hours before your check-in date to modify your reservation.</p>
                  </div>
                  <div>
                    <p className="font-medium text-foreground mb-1">What is the cancellation policy?</p>
                    <p className="text-sm text-muted-foreground">Free cancellation up to 48 hours before check-in. Late cancellations may incur charges.</p>
                  </div>
                  <div>
                    <p className="font-medium text-foreground mb-1">Can I request special accommodations?</p>
                    <p className="text-sm text-muted-foreground">Yes, please contact us or add special requests when booking. We'll do our best to accommodate your needs.</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </PageLoad>
  );
}