import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit, Trash2, Users, Calendar, Star, Settings, BarChart3, DollarSign, LogOut, Download, FileText, Bot } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Room, Booking, Amenity, InsertRoom, InsertBooking, InsertAmenity } from "@shared/schema";
import { BRAND_CONFIG } from "@shared/branding";
import { PageLoad, FadeInOnScroll } from "@/components/animated";
import AiOperations from "@/components/ai-operations";

export default function Admin() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'rooms' | 'bookings' | 'amenities' | 'analytics' | 'ai-operations' | 'customization' | 'api'>('dashboard');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [adminUser, setAdminUser] = useState<{ username: string; role: string } | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Data queries (moved above export functions)
  // Rooms Query - Always fetch for dashboard and analytics
  const { data: rooms = [], isLoading: roomsLoading } = useQuery<Room[]>({
    queryKey: ['/api/rooms'],
    queryFn: async () => {
      const response = await fetch('/api/rooms');
      const data = await response.json();
      return Array.isArray(data) ? data : [];
    },
    enabled: activeTab === 'dashboard' || activeTab === 'rooms' || activeTab === 'analytics',
  });

  // Bookings Query - Always fetch for dashboard and analytics
  const { data: bookings = [], isLoading: bookingsLoading } = useQuery<Booking[]>({
    queryKey: ['/api/bookings'],
    queryFn: async () => {
      const response = await fetch('/api/bookings');
      const data = await response.json();
      return Array.isArray(data) ? data : [];
    },
    enabled: activeTab === 'dashboard' || activeTab === 'bookings' || activeTab === 'analytics',
  });

  // Amenities Query
  const { data: amenities = [], isLoading: amenitiesLoading } = useQuery<Amenity[]>({
    queryKey: ['/api/amenities'],
    queryFn: async () => {
      const response = await fetch('/api/amenities');
      return response.json();
    },
    enabled: activeTab === 'amenities',
  });

  // Export functions
  const exportBookingsCSV = () => {
    console.log('📄 Export CSV button clicked!');
    console.log('Available bookings:', bookings.length);
    
    if (bookings.length === 0) {
      toast({
        title: "No Data",
        description: "No bookings available to export.",
        variant: "destructive",
      });
      return;
    }

    const csvHeaders = [
      'ID', 'First Name', 'Last Name', 'Email', 'Phone', 
      'Check In', 'Check Out', 'Room Type', 'Guests', 
      'Status', 'Special Requests', 'Created At'
    ];
    
    const csvData = bookings.map(booking => [
      booking.id,
      booking.firstName,
      booking.lastName,
      booking.email,
      booking.phone,
      booking.checkIn,
      booking.checkOut,
      booking.roomType,
      booking.guestCount ?? 1,
      booking.status,
      booking.specialRequests || '',
      new Date(booking.createdAt ?? Date.now()).toISOString().split('T')[0]
    ]);

    const csvContent = [csvHeaders, ...csvData]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `altura-bookings-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    
    toast({
      title: "Export Complete",
      description: `Exported ${bookings.length} bookings to CSV file.`,
    });
  };

  const exportRevenueReport = () => {
    console.log('📊 Export Report button clicked!');
    console.log('Bookings data:', bookings);
    console.log('Rooms data:', rooms);
    
    const reportDate = new Date().toLocaleDateString();
    const confirmedBookings = bookings.filter(b => b.status === 'confirmed').length;
    const pendingBookings = bookings.filter(b => b.status === 'pending').length;
    const cancelledBookings = bookings.filter(b => b.status === 'cancelled').length;
    
    const totalRevenue = bookings
      .filter(b => b.status === 'confirmed')
      .reduce((sum, booking) => {
        const room = rooms.find(r => r.roomType === booking.roomType);
        if (room) {
          const checkIn = new Date(booking.checkIn);
          const checkOut = new Date(booking.checkOut);
          const days = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
          return sum + (Number(room.price) * days);
        }
        return sum;
      }, 0);

    const avgBookingValue = totalRevenue > 0 ? (totalRevenue / Math.max(confirmedBookings, 1)).toFixed(2) : '0.00';

    const reportContent = `
ALTURA - REVENUE ANALYTICS REPORT
Generated: ${reportDate}
========================================

REVENUE SUMMARY
---------------
Total Revenue: €${totalRevenue.toFixed(2)}
Average Booking Value: €${avgBookingValue}
Total Bookings: ${bookings.length}

BOOKING STATUS BREAKDOWN
------------------------
Confirmed Bookings: ${confirmedBookings}
Pending Bookings: ${pendingBookings}
Cancelled Bookings: ${cancelledBookings}

ROOM TYPE PERFORMANCE
---------------------
${rooms.map(room => {
  const roomBookings = bookings.filter(b => b.roomType === room.roomType && b.status === 'confirmed');
  const roomRevenue = roomBookings.reduce((sum, booking) => {
    const checkIn = new Date(booking.checkIn);
    const checkOut = new Date(booking.checkOut);
    const days = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
    return sum + (Number(room.price) * days);
  }, 0);
  
  return `${room.title}: ${roomBookings.length} bookings, €${roomRevenue.toFixed(2)} revenue`;
}).join('\n')}

DETAILED BOOKINGS
-----------------
${bookings.map(booking => {
  const room = rooms.find(r => r.roomType === booking.roomType);
  const checkIn = new Date(booking.checkIn);
  const checkOut = new Date(booking.checkOut);
  const days = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
  const value = room ? (Number(room.price) * days) : 0;
  
  return `${booking.firstName} ${booking.lastName} | ${booking.email} | ${booking.checkIn} to ${booking.checkOut} | ${booking.roomType} | €${value.toFixed(2)} | ${booking.status}`;
}).join('\n')}

Report End
========================================
`;

    const blob = new Blob([reportContent], { type: 'text/plain;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `altura-revenue-report-${new Date().toISOString().split('T')[0]}.txt`;
    link.click();

    toast({
      title: "Report Generated",
      description: "Revenue analytics report has been downloaded.",
    });
  };

  // Check authentication
  useEffect(() => {
    let active = true;
    fetch("/api/admin/session")
      .then(async (response) => {
        if (!response.ok) throw new Error("Staff session is unavailable");
        return response.json();
      })
      .then((staff) => {
        if (active) setAdminUser(staff);
      })
      .catch(() => {
        if (active) setLocation("/admin-login");
      })
      .finally(() => {
        if (active) setAuthReady(true);
      });
    return () => { active = false; };
  }, [setLocation]);

  const handleLogout = async () => {
    await fetch("/api/admin/session", { method: "DELETE" });
    setAdminUser(null);
    toast({
      title: "Logged Out",
      description: "You have been successfully logged out.",
    });
    setLocation("/admin-login");
  };

  // API Status Query
  const { data: apiStatus } = useQuery({
    queryKey: ['/api/health'],
    queryFn: async () => {
      const response = await fetch('/api/health');
      return response.json();
    },
  });



  // Create Room Mutation
  const createRoomMutation = useMutation({
    mutationFn: async (roomData: InsertRoom) => {
      return apiRequest('/api/rooms', {
        method: 'POST',
        body: roomData,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rooms'] });
      setIsDialogOpen(false);
      toast({
        title: "Room Created",
        description: "New room has been added successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create room. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update Room Mutation
  const updateRoomMutation = useMutation({
    mutationFn: async ({ id, roomData }: { id: string; roomData: Partial<InsertRoom> }) => {
      return apiRequest(`/api/rooms/${id}`, {
        method: 'PATCH',
        body: roomData,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rooms'] });
      setIsEditDialogOpen(false);
      setEditingRoom(null);
      toast({
        title: "Room Updated",
        description: "Room has been updated successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update room. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete Room Mutation
  const deleteRoomMutation = useMutation({
    mutationFn: async (roomId: string) => {
      return apiRequest(`/api/rooms/${roomId}`, {
        method: 'DELETE',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rooms'] });
      toast({
        title: "Room Deleted",
        description: "Room has been removed successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete room. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update Booking Status
  const updateBookingMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      return apiRequest(`/api/bookings/${id}/status`, {
        method: 'PATCH',
        body: { status },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/bookings'] });
      toast({
        title: "Status Updated",
        description: "Booking status has been updated successfully.",
      });
    },
  });

  // Handler functions for buttons
  const handleManageStaff = () => {
    console.log('👥 Manage Staff clicked');
    setLocation('/staff');
  };

  const handleViewReviews = () => {
    console.log('⭐ View Reviews clicked');
    setLocation('/reviews');
  };

  // Analytics calculations - Safe array operations
  const safeBookings = Array.isArray(bookings) ? bookings : [];
  const safeRooms = Array.isArray(rooms) ? rooms : [];
  
  const totalRooms = safeRooms.length;
  const totalBookings = safeBookings.length;
  const confirmedBookings = safeBookings.filter(b => b.status === 'confirmed').length;
  const totalRevenue = safeBookings.reduce((sum, booking) => {
    const days = Math.ceil((new Date(booking.checkOut).getTime() - new Date(booking.checkIn).getTime()) / (1000 * 60 * 60 * 24));
    const roomPrice = safeRooms.find(r => r.roomType === booking.roomType)?.price || 0;
    return sum + (days * Number(roomPrice));
  }, 0);
  const occupancyRate = totalRooms > 0 ? ((confirmedBookings / totalRooms) * 100).toFixed(1) : '0';

  const handleCreateRoom = (formData: FormData) => {
    const roomData = {
      title: formData.get('title') as string,
      description: formData.get('description') as string,
      price: formData.get('price') as string,
      roomType: formData.get('roomType') as string,
      bedType: formData.get('bedType') as string,
      size: formData.get('size') as string,
      maxOccupancy: parseInt(formData.get('maxGuests') as string),
      amenities: [],
      isAvailable: true,
    };
    createRoomMutation.mutate(roomData);
  };

  // Do not render protected workspace until the server verifies the session.
  if (!authReady || !adminUser) {
    return null;
  }

  const apiEndpoints = [
    { method: 'GET', path: '/api/health', description: 'API health check' },
    { method: 'GET', path: '/api/rooms', description: 'Get all rooms' },
    { method: 'GET', path: '/api/rooms/:id', description: 'Get room by ID' },
    { method: 'GET', path: '/api/rooms/type/:roomType', description: 'Get rooms by type' },
    { method: 'POST', path: '/api/rooms', description: 'Create new room' },
    { method: 'PUT', path: '/api/rooms/:id', description: 'Update room' },
    { method: 'GET', path: '/api/bookings', description: 'Get all bookings' },
    { method: 'POST', path: '/api/bookings', description: 'Create booking' },
    { method: 'GET', path: '/api/bookings/:id', description: 'Get booking by ID' },
    { method: 'PATCH', path: '/api/bookings/:id/status', description: 'Update booking status' },
    { method: 'GET', path: '/api/users/:id', description: 'Get user by ID' },
    { method: 'POST', path: '/api/users', description: 'Create user' },
    { method: 'GET', path: '/api/reviews', description: 'Get all reviews' },
    { method: 'POST', path: '/api/reviews', description: 'Create review' },
    { method: 'GET', path: '/api/amenities', description: 'Get all amenities' },
    { method: 'POST', path: '/api/amenities', description: 'Create amenity' },
  ];

  return (
    <PageLoad className="min-h-screen bg-background text-foreground">
      <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8 py-4 sm:py-8">
        <div className="flex flex-col sm:flex-row gap-4 sm:justify-between sm:items-center mb-6 sm:mb-8">
          <div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground mb-2">{BRAND_CONFIG.name} - Admin Dashboard</h1>
            <p className="text-muted-foreground">
              Welcome back, {adminUser.username || "Administrator"}
            </p>
          </div>
          <Button
            onClick={handleLogout}
            variant="outline"
            className="border-border hover:bg-muted"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>

        {/* Navigation Tabs - Mobile Optimized */}
        <div className="flex flex-wrap gap-2 mb-6 sm:mb-8">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
            { id: 'rooms', label: 'Rooms', icon: Settings },
            { id: 'bookings', label: 'Bookings', icon: Calendar },
            { id: 'amenities', label: 'Amenities', icon: Star },
            { id: 'analytics', label: 'Analytics', icon: DollarSign },
             { id: 'ai-operations', label: 'AI Operations', icon: Bot },
            { id: 'customization', label: 'White-Label', icon: Edit },
            { id: 'api', label: 'API Docs', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <Button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                variant={activeTab === tab.id ? "default" : "ghost"}
                className={`${
                  activeTab === tab.id 
                    ? "bg-luxury-gold text-black hover:bg-luxury-gold/90" 
                    : "hover:bg-muted"
                } flex items-center gap-2`}
              >
                {Icon && <Icon className="w-4 h-4" />}
                {tab.label}
              </Button>
            );
          })}
        </div>

        {/* API Status */}
        {apiStatus && (
          <Card className="mb-8 bg-card border-border">
            <CardHeader>
              <CardTitle className="text-foreground">System Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-4">
                <Badge variant="secondary" className="bg-green-500/10 text-green-500">
                  {apiStatus.status}
                </Badge>
                <span className="text-muted-foreground">Database: {apiStatus.database}</span>
                <span className="text-muted-foreground">Last check: {new Date(apiStatus.timestamp).toLocaleString()}</span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Content based on active tab */}
        {activeTab === 'dashboard' && (
          <div className="grid gap-6">
            {/* Key Metrics - Mobile Optimized */}
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
              <Card className="bg-card border-border">
                <CardContent className="p-3 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-xs sm:text-sm font-medium">Total Rooms</p>
                      <p className="text-xl sm:text-3xl font-bold text-foreground">{totalRooms}</p>
                    </div>
                    <Settings className="h-6 w-6 sm:h-8 sm:w-8 text-luxury-gold" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-card border-border">
                <CardContent className="p-3 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-xs sm:text-sm font-medium">Total Bookings</p>
                      <p className="text-xl sm:text-3xl font-bold text-foreground">{totalBookings}</p>
                    </div>
                    <Calendar className="h-6 w-6 sm:h-8 sm:w-8 text-luxury-gold" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-card border-border">
                <CardContent className="p-3 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-xs sm:text-sm font-medium">Occupancy Rate</p>
                      <p className="text-xl sm:text-3xl font-bold text-foreground">{occupancyRate}%</p>
                    </div>
                    <BarChart3 className="h-6 w-6 sm:h-8 sm:w-8 text-luxury-gold" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-card border-border">
                <CardContent className="p-3 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-xs sm:text-sm font-medium">Revenue</p>
                      <p className="text-xl sm:text-3xl font-bold text-foreground">€{totalRevenue}</p>
                    </div>
                    <DollarSign className="h-6 w-6 sm:h-8 sm:w-8 text-luxury-gold" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Quick Actions */}
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-foreground flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2 sm:gap-4 mb-6">
                  <Button 
                    variant="outline" 
                    className="border-border hover:bg-muted"
                    onClick={() => setLocation('/revenue')}
                  >
                    <BarChart3 className="w-4 h-4 mr-2" />
                    Revenue Analytics
                  </Button>
                  <Button 
                    variant="outline" 
                    className="border-border hover:bg-muted"
                    onClick={() => setLocation('/loyalty')}
                  >
                    <Star className="w-4 h-4 mr-2" />
                    Loyalty Program
                  </Button>
                  <Button 
                    variant="outline" 
                    className="border-border hover:bg-muted"
                    onClick={handleManageStaff}
                  >
                    <Users className="w-4 h-4 mr-2" />
                    Manage Staff
                  </Button>
                </div>
                <div className="flex flex-wrap gap-4">
                  <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                      <Button className="bg-luxury-gold text-black hover:bg-luxury-gold/90">
                        <Plus className="w-4 h-4 mr-2" />
                        Add New Room
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-card border-border">
                      <DialogHeader>
                        <DialogTitle className="text-foreground">Create New Room</DialogTitle>
                      </DialogHeader>
                      <form onSubmit={(e) => {
                        e.preventDefault();
                        handleCreateRoom(new FormData(e.currentTarget));
                      }} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="title" className="text-foreground">Room Title</Label>
                            <Input id="title" name="title" required className="bg-background border-border" />
                          </div>
                          <div>
                            <Label htmlFor="roomType" className="text-foreground">Room Type</Label>
                            <Select name="roomType" required>
                              <SelectTrigger className="bg-background border-border">
                                <SelectValue placeholder="Select room type" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="standard">Standard</SelectItem>
                                <SelectItem value="deluxe">Deluxe</SelectItem>
                                <SelectItem value="suite">Suite</SelectItem>
                                <SelectItem value="premium">Premium</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label htmlFor="price" className="text-foreground">Price (€/night)</Label>
                            <Input id="price" name="price" type="number" required className="bg-background border-border" />
                          </div>
                          <div>
                            <Label htmlFor="maxGuests" className="text-foreground">Max Guests</Label>
                            <Input id="maxGuests" name="maxGuests" type="number" required className="bg-background border-border" />
                          </div>
                          <div>
                            <Label htmlFor="bedType" className="text-foreground">Bed Type</Label>
                            <Input id="bedType" name="bedType" placeholder="King Size" required className="bg-background border-border" />
                          </div>
                          <div>
                            <Label htmlFor="size" className="text-foreground">Size</Label>
                            <Input id="size" name="size" placeholder="45 sqm" required className="bg-background border-border" />
                          </div>
                        </div>
                        <div>
                          <Label htmlFor="description" className="text-foreground">Description</Label>
                          <Textarea id="description" name="description" required className="bg-background border-border" />
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button type="button" variant="ghost" onClick={() => setIsDialogOpen(false)}>
                            Cancel
                          </Button>
                          <Button type="submit" className="bg-luxury-gold text-black hover:bg-luxury-gold/90">
                            Create Room
                          </Button>
                        </div>
                      </form>
                    </DialogContent>
                  </Dialog>

                  <Button 
                    variant="outline" 
                    className="border-border hover:bg-muted"
                    onClick={handleViewReviews}
                  >
                    <Star className="w-4 h-4 mr-2" />
                    View Reviews
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Recent Bookings */}
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-foreground flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Recent Bookings
                </CardTitle>
              </CardHeader>
              <CardContent>
                {bookings.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">
                    No bookings yet. Bookings will appear here once guests start making reservations.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {bookings.slice(0, 5).map((booking) => (
                      <div key={booking.id} className="flex items-center justify-between p-4 rounded-lg bg-muted/50 border border-border">
                        <div>
                          <p className="font-medium text-foreground">{booking.firstName} {booking.lastName}</p>
                          <p className="text-sm text-muted-foreground">{booking.email}</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(booking.checkIn).toLocaleDateString()} - {new Date(booking.checkOut).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <Badge variant="outline" className={
                            booking.status === 'confirmed' ? 'border-green-500 text-green-500' :
                            booking.status === 'pending' ? 'border-yellow-500 text-yellow-500' :
                            'border-red-500 text-red-500'
                          }>
                            {booking.status}
                          </Badge>
                          <p className="text-sm text-muted-foreground mt-1">{booking.roomType}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="grid gap-6">
            <Card className="bg-card border-border">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="text-foreground">Revenue Analytics</CardTitle>
                  <div className="flex gap-2">
                    <Button
                      onClick={exportBookingsCSV}
                      variant="outline"
                      className="border-luxury-gold text-luxury-gold hover:bg-luxury-gold hover:text-black"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Export CSV
                    </Button>
                    <Button
                      onClick={exportRevenueReport}
                      variant="outline"
                      className="border-luxury-gold text-luxury-gold hover:bg-luxury-gold hover:text-black"
                    >
                      <FileText className="w-4 h-4 mr-2" />
                      Export Report
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-luxury-gold">€{totalRevenue}</p>
                    <p className="text-muted-foreground">Total Revenue</p>
                  </div>
                  <div className="text-center">
                    <p className="text-3xl font-bold text-luxury-gold">€{totalRevenue > 0 ? (totalRevenue / Math.max(totalBookings, 1)).toFixed(0) : 0}</p>
                    <p className="text-muted-foreground">Avg. Booking Value</p>
                  </div>
                  <div className="text-center">
                    <p className="text-3xl font-bold text-luxury-gold">{confirmedBookings}</p>
                    <p className="text-muted-foreground">Confirmed Bookings</p>
                  </div>
                </div>
                <div className="bg-muted/50 rounded-lg p-6 border border-border">
                  <p className="text-foreground font-medium mb-2">Booking Status Distribution</p>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Confirmed</span>
                      <span className="text-green-500 font-medium">{confirmedBookings}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Pending</span>
                      <span className="text-yellow-500 font-medium">{bookings.filter(b => b.status === 'pending').length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Cancelled</span>
                      <span className="text-red-500 font-medium">{bookings.filter(b => b.status === 'cancelled').length}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'ai-operations' && (
          <AiOperations />
        )}

        {activeTab === 'api' && (
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-foreground">Available API Endpoints</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {apiEndpoints.map((endpoint, index) => (
                  <div key={index} className="flex items-center justify-between p-4 rounded-lg bg-muted/50 border border-border">
                    <div className="flex items-center space-x-4">
                      <Badge 
                        variant="outline"
                        className={`
                          ${endpoint.method === 'GET' ? 'border-green-500 text-green-500' : ''}
                          ${endpoint.method === 'POST' ? 'border-blue-500 text-blue-500' : ''}
                          ${endpoint.method === 'PUT' ? 'border-yellow-500 text-yellow-500' : ''}
                          ${endpoint.method === 'PATCH' ? 'border-orange-500 text-orange-500' : ''}
                        `}
                      >
                        {endpoint.method}
                      </Badge>
                      <code className="text-foreground font-mono">{endpoint.path}</code>
                    </div>
                    <span className="text-muted-foreground">{endpoint.description}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === 'rooms' && (
           <Card className="bg-card border-border">
             <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
               <CardTitle className="text-lg text-foreground sm:text-xl">Rooms Management ({rooms.length})</CardTitle>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                   <Button className="w-full bg-luxury-gold text-black hover:bg-luxury-gold/90 sm:w-auto">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Room
                  </Button>
                </DialogTrigger>
                 <DialogContent className="w-[calc(100%-2rem)] max-h-[90vh] overflow-y-auto bg-card border-border sm:max-w-lg">
                  <DialogHeader>
                    <DialogTitle className="text-foreground">Create New Room</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={(e) => {
                    e.preventDefault();
                    console.log('Create room form submitted');
                    const formData = new FormData(e.currentTarget);
                    const roomData = {
                      title: formData.get('title') as string,
                      description: formData.get('description') as string,
                      price: formData.get('price') as string,
                      roomType: formData.get('roomType') as string,
                      bedType: formData.get('bedType') as string,
                      size: formData.get('size') as string,
                      maxOccupancy: parseInt(formData.get('maxGuests') as string) || 2,
                    };
                    console.log('Room data:', roomData);
                    createRoomMutation.mutate(roomData);
                  }} className="space-y-4">
                     <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="title" className="text-foreground">Room Title</Label>
                        <Input id="title" name="title" required className="bg-background border-border" />
                      </div>
                      <div>
                        <Label htmlFor="roomType" className="text-foreground">Room Type</Label>
                        <select name="roomType" required className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background">
                          <option value="">Select room type</option>
                          <option value="standard">Standard</option>
                          <option value="deluxe">Deluxe</option>
                          <option value="suite">Suite</option>
                          <option value="premium">Premium</option>
                        </select>
                      </div>
                      <div>
                        <Label htmlFor="price" className="text-foreground">Price (€/night)</Label>
                        <Input id="price" name="price" type="number" required className="bg-background border-border" />
                      </div>
                      <div>
                        <Label htmlFor="maxGuests" className="text-foreground">Max Guests</Label>
                        <Input id="maxGuests" name="maxGuests" type="number" required className="bg-background border-border" />
                      </div>
                      <div>
                        <Label htmlFor="bedType" className="text-foreground">Bed Type</Label>
                        <Input id="bedType" name="bedType" placeholder="King Size" required className="bg-background border-border" />
                      </div>
                      <div>
                        <Label htmlFor="size" className="text-foreground">Size</Label>
                        <Input id="size" name="size" placeholder="45 sqm" required className="bg-background border-border" />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="description" className="text-foreground">Description</Label>
                      <Textarea id="description" name="description" required className="bg-background border-border" />
                    </div>
                     <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                       <Button type="button" variant="ghost" className="w-full sm:w-auto" onClick={() => setIsDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button 
                        type="submit" 
                         className="w-full bg-luxury-gold text-black hover:bg-luxury-gold/90 sm:w-auto"
                        disabled={createRoomMutation.isPending}
                      >
                        {createRoomMutation.isPending ? 'Creating...' : 'Create Room'}
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>

              {/* Edit Room Dialog */}
              <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                 <DialogContent className="w-[calc(100%-2rem)] max-h-[90vh] overflow-y-auto bg-card border-border sm:max-w-lg">
                  <DialogHeader>
                    <DialogTitle className="text-foreground">Edit Room</DialogTitle>
                  </DialogHeader>
                  {editingRoom && (
                    <form onSubmit={(e) => {
                      e.preventDefault();
                      console.log('Edit room form submitted');
                      const formData = new FormData(e.currentTarget);
                      const roomData = {
                        title: formData.get('title') as string,
                        description: formData.get('description') as string,
                        price: formData.get('price') as string,
                        roomType: formData.get('roomType') as string,
                        bedType: formData.get('bedType') as string,
                        size: formData.get('size') as string,
                        maxOccupancy: parseInt(formData.get('maxGuests') as string) || 2,
                      };
                      console.log('Updating room with data:', roomData);
                      updateRoomMutation.mutate({ id: editingRoom.id, roomData });
                    }} className="space-y-4">
                       <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <Label htmlFor="edit-title" className="text-foreground">Room Title</Label>
                          <Input id="edit-title" name="title" defaultValue={editingRoom.title} required className="bg-background border-border" />
                        </div>
                        <div>
                          <Label htmlFor="edit-roomType" className="text-foreground">Room Type</Label>
                          <select name="roomType" defaultValue={editingRoom.roomType} required className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background">
                            <option value="">Select room type</option>
                            <option value="standard">Standard</option>
                            <option value="deluxe">Deluxe</option>
                            <option value="suite">Suite</option>
                            <option value="premium">Premium</option>
                          </select>
                        </div>
                        <div>
                          <Label htmlFor="edit-price" className="text-foreground">Price (€/night)</Label>
                          <Input id="edit-price" name="price" type="number" defaultValue={editingRoom.price} required className="bg-background border-border" />
                        </div>
                        <div>
                          <Label htmlFor="edit-maxGuests" className="text-foreground">Max Guests</Label>
                          <Input id="edit-maxGuests" name="maxGuests" type="number" defaultValue={editingRoom.maxOccupancy ?? 2} required className="bg-background border-border" />
                        </div>
                        <div>
                          <Label htmlFor="edit-bedType" className="text-foreground">Bed Type</Label>
                          <Input id="edit-bedType" name="bedType" defaultValue={editingRoom.bedType ?? ""} required className="bg-background border-border" />
                        </div>
                        <div>
                          <Label htmlFor="edit-size" className="text-foreground">Size</Label>
                          <Input id="edit-size" name="size" defaultValue={editingRoom.size ?? ""} required className="bg-background border-border" />
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="edit-description" className="text-foreground">Description</Label>
                          <Textarea id="edit-description" name="description" defaultValue={editingRoom.description ?? ""} required className="bg-background border-border" />
                      </div>
                       <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                         <Button type="button" variant="ghost" className="w-full sm:w-auto" onClick={() => setIsEditDialogOpen(false)}>
                          Cancel
                        </Button>
                         <Button type="submit" className="w-full bg-luxury-gold text-black hover:bg-luxury-gold/90 sm:w-auto" disabled={updateRoomMutation.isPending}>
                          {updateRoomMutation.isPending ? 'Updating...' : 'Update Room'}
                        </Button>
                      </div>
                    </form>
                  )}
                </DialogContent>
              </Dialog>
            </CardHeader>
             <CardContent className="p-3 sm:p-6">
              {roomsLoading ? (
                <p className="text-muted-foreground">Loading rooms...</p>
              ) : rooms.length === 0 ? (
                <div className="text-center py-12">
                  <Settings className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground mb-4">No rooms available yet</p>
                  <p className="text-sm text-muted-foreground">Create your first room to start accepting bookings</p>
                </div>
              ) : (
                <div className="grid gap-4">
                   {rooms.map((room) => (
                     <div key={room.id} className="rounded-lg border border-border bg-muted/50 p-4 transition-colors hover:border-luxury-gold/50 sm:p-6">
                       <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex-1">
                           <div className="mb-2 flex flex-wrap items-center gap-2 sm:gap-3">
                             <h3 className="text-lg font-medium text-foreground sm:text-xl">{room.title}</h3>
                             <Badge variant="outline" className="border-luxury-gold text-luxury-gold">
                              {room.roomType}
                            </Badge>
                            {room.isAvailable && (
                              <Badge variant="outline" className="border-green-500 text-green-500">
                                Available
                              </Badge>
                            )}
                          </div>
                          <p className="text-muted-foreground mb-3">{room.description}</p>
                           <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                            <span>👥 {room.maxOccupancy ?? 1} guests</span>
                            <span>🛏️ {room.bedType}</span>
                            <span>📐 {room.size}</span>
                          </div>
                        </div>
                         <div className="w-full text-left sm:w-auto sm:text-right">
                           <p className="mb-1 text-2xl font-bold text-luxury-gold">€{room.price}</p>
                           <p className="text-sm text-muted-foreground">per night</p>
                           <div className="mt-4 flex w-full gap-2 sm:justify-end">
                            <Button 
                              variant="outline" 
                              size="sm" 
                               className="flex-1 border-border hover:bg-muted sm:flex-none"
                               aria-label={`Edit ${room.title}`}
                               title={`Edit ${room.title}`}
                              onClick={() => {
                                console.log('Edit room clicked for:', room.id);
                                setEditingRoom(room);
                                setIsEditDialogOpen(true);
                              }}
                            >
                               <Edit className="mr-2 h-4 w-4" /><span className="sm:hidden">Edit</span>
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm" 
                               className="flex-1 border-red-500 text-red-500 hover:bg-red-500/10 sm:flex-none"
                               aria-label={`Delete ${room.title}`}
                               title={`Delete ${room.title}`}
                              onClick={() => {
                                console.log('Delete button clicked for room:', room.id);
                                deleteRoomMutation.mutate(room.id);
                              }}
                              disabled={deleteRoomMutation.isPending}
                            >
                               <Trash2 className="mr-2 h-4 w-4" /><span className="sm:hidden">Delete</span>
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'bookings' && (
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-foreground">Bookings Management ({bookings.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {bookingsLoading ? (
                <p className="text-muted-foreground">Loading bookings...</p>
              ) : bookings.length === 0 ? (
                <div className="text-center py-12">
                  <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground mb-4">No bookings yet</p>
                  <p className="text-sm text-muted-foreground">Bookings will appear here when guests make reservations through your website</p>
                </div>
              ) : (
                <div className="grid gap-6">
                  {bookings.map((booking) => {
                    const checkIn = new Date(booking.checkIn);
                    const checkOut = new Date(booking.checkOut);
                    const days = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
                    const roomPrice = rooms.find(r => r.roomType === booking.roomType)?.price || 0;
                    const totalPrice = days * Number(roomPrice);

                    return (
                      <div key={booking.id} className="p-6 rounded-lg bg-muted/50 border border-border hover:border-luxury-gold/50 transition-colors">
                        <div className="flex justify-between items-start mb-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="text-xl font-medium text-foreground">
                                {booking.firstName} {booking.lastName}
                              </h3>
                              <Badge variant="outline" className={
                                booking.status === 'confirmed' ? 'border-green-500 text-green-500' :
                                booking.status === 'pending' ? 'border-yellow-500 text-yellow-500' :
                                'border-red-500 text-red-500'
                              }>
                                {booking.status}
                              </Badge>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-4 mb-4">
                              <div>
                                <p className="text-sm text-muted-foreground">Contact</p>
                                <p className="text-foreground">{booking.email}</p>
                                <p className="text-foreground">{booking.phone}</p>
                              </div>
                              <div>
                                <p className="text-sm text-muted-foreground">Guests</p>
                                <p className="text-foreground">{booking.guestCount ?? 1} guests</p>
                              </div>
                            </div>

                            <div className="grid grid-cols-3 gap-4 mb-4">
                              <div>
                                <p className="text-sm text-muted-foreground">Check-in</p>
                                <p className="text-foreground font-medium">{checkIn.toLocaleDateString()}</p>
                              </div>
                              <div>
                                <p className="text-sm text-muted-foreground">Check-out</p>
                                <p className="text-foreground font-medium">{checkOut.toLocaleDateString()}</p>
                              </div>
                              <div>
                                <p className="text-sm text-muted-foreground">Duration</p>
                                <p className="text-foreground font-medium">{days} night{days > 1 ? 's' : ''}</p>
                              </div>
                            </div>

                            <div className="mb-4">
                              <p className="text-sm text-muted-foreground">Room Type</p>
                              <p className="text-foreground font-medium capitalize">{booking.roomType}</p>
                            </div>

                            {booking.specialRequests && (
                              <div className="mb-4">
                                <p className="text-sm text-muted-foreground">Special Requests</p>
                                <p className="text-foreground text-sm bg-background rounded p-3 border border-border">
                                  {booking.specialRequests}
                                </p>
                              </div>
                            )}
                          </div>
                          
                          <div className="text-right">
                            <p className="text-3xl font-bold text-luxury-gold mb-2">€{totalPrice}</p>
                            <p className="text-sm text-muted-foreground mb-4">Total ({days} × €{roomPrice})</p>
                            
                            <div className="flex flex-col gap-2">
                              {booking.status === 'pending' && (
                                <Button 
                                  onClick={() => {
                                    console.log('Confirm booking clicked for:', booking.id);
                                    updateBookingMutation.mutate({ id: booking.id, status: 'confirmed' });
                                  }}
                                  className="bg-green-500 hover:bg-green-600 text-white"
                                  disabled={updateBookingMutation.isPending}
                                >
                                  Confirm
                                </Button>
                              )}
                              {booking.status !== 'cancelled' && (
                                <Button 
                                  onClick={() => {
                                    console.log('Cancel booking clicked for:', booking.id);
                                    updateBookingMutation.mutate({ id: booking.id, status: 'cancelled' });
                                  }}
                                  variant="outline" 
                                  className="border-red-500 text-red-500 hover:bg-red-500/10"
                                  disabled={updateBookingMutation.isPending}
                                >
                                  Cancel
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                        
                        <div className="pt-4 border-t border-border">
                          <p className="text-xs text-muted-foreground">
                            Booking ID: {booking.id} • Created: {new Date(booking.createdAt ?? Date.now()).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'amenities' && (
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-foreground">Amenities ({Array.isArray(amenities) ? amenities.length : 0})</CardTitle>
            </CardHeader>
            <CardContent>
              {amenitiesLoading ? (
                <p className="text-muted-foreground">Loading amenities...</p>
              ) : (
                <div className="grid gap-4">
                  {Array.isArray(amenities) && amenities.map((amenity) => (
                    <div key={amenity.id} className="p-4 rounded-lg bg-muted/50 border border-border">
                      <h3 className="text-lg font-medium text-foreground">{amenity.name}</h3>
                      <p className="text-muted-foreground">{amenity.description}</p>
                      {amenity.category && (
                        <Badge variant="outline" className="mt-2">{amenity.category}</Badge>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* White-Label Customization Panel */}
        {activeTab === 'customization' && (
          <div className="space-y-4 sm:space-y-6">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-foreground flex items-center gap-2">
                  <Edit className="w-5 h-5" />
                  White-Label Customization
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 sm:space-y-6">
                <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                  <h3 className="text-blue-400 font-semibold mb-2">🎨 Easy Rebranding Guide</h3>
                  <p className="text-muted-foreground text-sm mb-3">
                    This platform is fully white-labeled! Buyers can customize everything in minutes.
                  </p>
                  <div className="text-sm space-y-1">
                    <div className="text-foreground">• <strong>Basic rebrand:</strong> 30 minutes</div>
                    <div className="text-foreground">• <strong>Full customization:</strong> 2-4 hours</div>
                    <div className="text-foreground">• <strong>Ready to launch:</strong> 4-8 hours maximum</div>
                  </div>
                </div>

                <div className="grid gap-4 sm:gap-6 sm:grid-cols-2">
                  {/* Brand Identity */}
                  <Card className="border-border">
                    <CardHeader>
                      <CardTitle className="text-lg text-foreground">🏷️ Brand Identity</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <Label className="text-foreground">Current Brand Name</Label>
                        <div className="p-3 bg-background border border-border rounded text-foreground font-medium">
                          {BRAND_CONFIG.name}
                        </div>
                      </div>
                      <div>
                        <Label className="text-foreground">Tagline</Label>
                        <div className="p-3 bg-background border border-border rounded text-muted-foreground text-sm">
                          {BRAND_CONFIG.tagline}
                        </div>
                      </div>
                      <div>
                        <Label className="text-foreground">Contact Info</Label>
                        <div className="p-3 bg-background border border-border rounded text-sm space-y-1">
                          <div className="text-foreground">📞 {BRAND_CONFIG.phone}</div>
                          <div className="text-foreground">📧 {BRAND_CONFIG.email}</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Customization Steps */}
                  <Card className="border-border">
                    <CardHeader>
                      <CardTitle className="text-lg text-foreground">⚡ Quick Setup</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3 text-sm">
                        <div className="flex items-start gap-3">
                          <div className="bg-luxury-gold text-black rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">1</div>
                          <div>
                            <div className="text-foreground font-medium">Edit Brand Config</div>
                            <div className="text-muted-foreground">Update shared/branding.ts with your hotel details</div>
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <div className="bg-luxury-gold text-black rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">2</div>
                          <div>
                            <div className="text-foreground font-medium">Replace Hero Images</div>
                            <div className="text-muted-foreground">Add your luxury hotel photography (4 images)</div>
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <div className="bg-luxury-gold text-black rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">3</div>
                          <div>
                            <div className="text-foreground font-medium">Customize AI Assistant</div>
                            <div className="text-muted-foreground">Update AI prompts with your amenities & rates</div>
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <div className="bg-luxury-gold text-black rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">4</div>
                          <div>
                            <div className="text-foreground font-medium">Launch!</div>
                            <div className="text-muted-foreground">Ready for bookings in under an hour</div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Business Value */}
                <Card className="border-border">
                  <CardHeader>
                    <CardTitle className="text-lg text-foreground">💰 What Buyers Get</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="text-center p-4 bg-background border border-border rounded">
                        <div className="text-2xl mb-2">🏨</div>
                        <div className="text-foreground font-medium mb-1">Professional Hotel Website</div>
                        <div className="text-muted-foreground text-sm">Launch in 24 hours</div>
                      </div>
                      <div className="text-center p-4 bg-background border border-border rounded">
                        <div className="text-2xl mb-2">📊</div>
                        <div className="text-foreground font-medium mb-1">Admin Dashboard</div>
                        <div className="text-muted-foreground text-sm">Complete management system</div>
                      </div>
                      <div className="text-center p-4 bg-background border border-border rounded">
                        <div className="text-2xl mb-2">🤖</div>
                        <div className="text-foreground font-medium mb-1">AI Customer Support</div>
                        <div className="text-muted-foreground text-sm">24/7 automated assistance</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </PageLoad>
  );
}