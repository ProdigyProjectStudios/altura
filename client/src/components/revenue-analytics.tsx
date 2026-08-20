import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, 
  Tooltip, Legend, ResponsiveContainer, AreaChart, Area 
} from 'recharts';
import { 
  TrendingUp, TrendingDown, DollarSign, Users, Calendar, 
  Target, ArrowUpRight, ArrowDownRight, Percent, Building,
  Download, FileText
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import type { Booking, Room } from "@shared/schema";

interface RevenueData {
  month: string;
  revenue: number;
  bookings: number;
  occupancy: number;
  averageDailyRate: number;
  revPAR: number;
}

interface KPICard {
  title: string;
  value: string;
  change: number;
  trend: 'up' | 'down';
  icon: React.ReactNode;
  target?: string;
}

export default function RevenueAnalytics() {
  const [timeRange, setTimeRange] = useState("12m");
  const [selectedMetric, setSelectedMetric] = useState("revenue");
  const { toast } = useToast();

  // Fetch real data from API
  const { data: bookings = [] } = useQuery<Booking[]>({
    queryKey: ['/api/bookings'],
    queryFn: async () => {
      const response = await fetch('/api/bookings');
      return response.json();
    },
  });

  const { data: rooms = [] } = useQuery<Room[]>({
    queryKey: ['/api/rooms'],
    queryFn: async () => {
      const response = await fetch('/api/rooms');
      return response.json();
    },
  });

  // Export functions (same as admin dashboard)
  const exportBookingsCSV = () => {
    console.log('📄 Export CSV button clicked from Revenue Analytics!');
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
    console.log('📊 Export Report button clicked from Revenue Analytics!');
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

  // Sample data - in real app this would come from API
  const revenueData: RevenueData[] = [
    { month: 'Jan', revenue: 125000, bookings: 245, occupancy: 78, averageDailyRate: 320, revPAR: 250 },
    { month: 'Feb', revenue: 138000, bookings: 268, occupancy: 82, averageDailyRate: 325, revPAR: 266 },
    { month: 'Mar', revenue: 152000, bookings: 295, occupancy: 85, averageDailyRate: 335, revPAR: 285 },
    { month: 'Apr', revenue: 165000, bookings: 312, occupancy: 88, averageDailyRate: 340, revPAR: 299 },
    { month: 'May', revenue: 178000, bookings: 325, occupancy: 91, averageDailyRate: 345, revPAR: 314 },
    { month: 'Jun', revenue: 195000, bookings: 348, occupancy: 94, averageDailyRate: 350, revPAR: 329 },
    { month: 'Jul', revenue: 210000, bookings: 375, occupancy: 96, averageDailyRate: 355, revPAR: 341 },
    { month: 'Aug', revenue: 198000, bookings: 358, occupancy: 93, averageDailyRate: 352, revPAR: 327 },
    { month: 'Sep', revenue: 182000, bookings: 335, occupancy: 89, averageDailyRate: 348, revPAR: 310 },
    { month: 'Oct', revenue: 168000, bookings: 318, occupancy: 86, averageDailyRate: 345, revPAR: 296 },
    { month: 'Nov', revenue: 155000, bookings: 298, occupancy: 83, averageDailyRate: 342, revPAR: 284 },
    { month: 'Dec', revenue: 175000, bookings: 325, occupancy: 87, averageDailyRate: 348, revPAR: 302 }
  ];

  const roomTypeRevenue = [
    { name: 'Standard Room', value: 35, revenue: 650000, color: '#8884d8' },
    { name: 'Luxury Suite', value: 45, revenue: 820000, color: '#82ca9d' },
    { name: 'Penthouse', value: 20, revenue: 380000, color: '#ffc658' }
  ];

  const kpiCards: KPICard[] = [
    {
      title: "Total Revenue",
      value: "€2.14M",
      change: 12.5,
      trend: 'up',
      icon: <DollarSign className="w-5 h-5" />,
      target: "€2.2M"
    },
    {
      title: "Average Daily Rate",
      value: "€345",
      change: 8.2,
      trend: 'up',
      icon: <Target className="w-5 h-5" />,
      target: "€350"
    },
    {
      title: "Occupancy Rate",
      value: "87.2%",
      change: -2.1,
      trend: 'down',
      icon: <Building className="w-5 h-5" />,
      target: "90%"
    },
    {
      title: "RevPAR",
      value: "€301",
      change: 5.8,
      trend: 'up',
      icon: <Percent className="w-5 h-5" />,
      target: "€315"
    },
    {
      title: "Total Bookings",
      value: "3,856",
      change: 15.3,
      trend: 'up',
      icon: <Users className="w-5 h-5" />,
      target: "4,000"
    },
    {
      title: "Avg Booking Value",
      value: "€556",
      change: 4.7,
      trend: 'up',
      icon: <Calendar className="w-5 h-5" />,
      target: "€580"
    }
  ];

  const currentMonth = revenueData[revenueData.length - 1];
  const previousMonth = revenueData[revenueData.length - 2];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-light text-foreground">Revenue Analytics</h1>
          <p className="text-muted-foreground">Comprehensive financial performance overview</p>
        </div>
        <div className="flex gap-2">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="3m">Last 3 months</SelectItem>
              <SelectItem value="6m">Last 6 months</SelectItem>
              <SelectItem value="12m">Last 12 months</SelectItem>
              <SelectItem value="24m">Last 24 months</SelectItem>
            </SelectContent>
          </Select>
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

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpiCards.map((kpi, index) => (
          <Card key={index} className="bg-card border-border">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="text-muted-foreground">{kpi.icon}</div>
                <div className={`flex items-center gap-1 text-sm ${
                  kpi.trend === 'up' ? 'text-green-500' : 'text-red-500'
                }`}>
                  {kpi.trend === 'up' ? (
                    <ArrowUpRight className="w-4 h-4" />
                  ) : (
                    <ArrowDownRight className="w-4 h-4" />
                  )}
                  {Math.abs(kpi.change)}%
                </div>
              </div>
              <div className="mt-2">
                <div className="text-2xl font-bold text-foreground">{kpi.value}</div>
                <div className="text-sm text-muted-foreground">{kpi.title}</div>
                {kpi.target && (
                  <div className="text-xs text-muted-foreground mt-1">
                    Target: {kpi.target}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Charts */}
      <Tabs defaultValue="revenue" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="revenue">Revenue Trends</TabsTrigger>
          <TabsTrigger value="occupancy">Occupancy & ADR</TabsTrigger>
          <TabsTrigger value="breakdown">Revenue Breakdown</TabsTrigger>
          <TabsTrigger value="forecast">Forecast</TabsTrigger>
        </TabsList>

        <TabsContent value="revenue" className="space-y-4">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-foreground">Monthly Revenue Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <AreaChart data={revenueData}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#D4AF37" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip 
                    formatter={(value: any) => [`€${value.toLocaleString()}`, 'Revenue']}
                    labelFormatter={(label: any) => `Month: ${label}`}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="revenue" 
                    stroke="#D4AF37" 
                    fillOpacity={1} 
                    fill="url(#colorRevenue)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-foreground">Monthly Bookings</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={revenueData}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="bookings" fill="#D4AF37" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-foreground">Revenue vs Target</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={revenueData}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Line 
                      type="monotone" 
                      dataKey="revenue" 
                      stroke="#D4AF37" 
                      strokeWidth={2}
                      name="Actual Revenue"
                    />
                    <Line 
                      type="monotone" 
                      dataKey={(entry: any) => entry.revenue * 1.1} 
                      stroke="#666" 
                      strokeDasharray="5 5"
                      name="Target Revenue"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="occupancy" className="space-y-4">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-foreground">Occupancy Rate & Average Daily Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="month" />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip />
                  <Legend />
                  <Line 
                    yAxisId="left"
                    type="monotone" 
                    dataKey="occupancy" 
                    stroke="#82ca9d" 
                    strokeWidth={2}
                    name="Occupancy Rate (%)"
                  />
                  <Line 
                    yAxisId="right"
                    type="monotone" 
                    dataKey="averageDailyRate" 
                    stroke="#D4AF37" 
                    strokeWidth={2}
                    name="Average Daily Rate (€)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="breakdown" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-foreground">Revenue by Room Type</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={roomTypeRevenue}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {roomTypeRevenue.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-foreground">Performance Metrics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {roomTypeRevenue.map((room, index) => (
                  <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-4 h-4 rounded-full" 
                        style={{ backgroundColor: room.color }}
                      ></div>
                      <span className="text-foreground font-medium">{room.name}</span>
                    </div>
                    <div className="text-right">
                      <div className="text-foreground font-semibold">
                        €{room.revenue.toLocaleString()}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {room.value}% of total
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="forecast" className="space-y-4">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-foreground">Revenue Forecast</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-muted/50 rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-foreground">€2.4M</div>
                  <div className="text-sm text-muted-foreground">Projected Next Year</div>
                  <Badge variant="outline" className="mt-2 text-green-500 border-green-500">
                    +12% Growth
                  </Badge>
                </div>
                <div className="bg-muted/50 rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-foreground">89.5%</div>
                  <div className="text-sm text-muted-foreground">Avg Occupancy Target</div>
                  <Badge variant="outline" className="mt-2 text-luxury-gold border-luxury-gold">
                    Achievable
                  </Badge>
                </div>
                <div className="bg-muted/50 rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-foreground">€365</div>
                  <div className="text-sm text-muted-foreground">Target ADR</div>
                  <Badge variant="outline" className="mt-2 text-blue-500 border-blue-500">
                    +6% Increase
                  </Badge>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                Forecast based on historical data, market trends, and seasonal patterns. 
                Projections assume continued service excellence and strategic pricing optimization.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}