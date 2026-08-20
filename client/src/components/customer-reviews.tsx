import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { Star, ThumbsUp, MessageSquare, Filter, Search, TrendingUp } from "lucide-react";

interface Review {
  id: string;
  guestName: string;
  guestAvatar?: string;
  roomType: string;
  rating: number;
  title: string;
  comment: string;
  date: string;
  verified: boolean;
  helpful: number;
  category: 'excellent' | 'good' | 'average' | 'poor';
  tags: string[];
}

export default function CustomerReviews() {
  const { toast } = useToast();
  
  const [reviews, setReviews] = useState<Review[]>([
    {
      id: '1',
      guestName: 'Sarah Thompson',
      roomType: 'Premium Suite',
      rating: 5,
      title: 'Absolutely Outstanding Experience',
      comment: 'From the moment we arrived, the staff went above and beyond. The room was immaculate, the view was breathtaking, and the service was impeccable. The concierge helped us plan our entire stay and made excellent restaurant recommendations. Will definitely be returning!',
      date: '2025-07-15',
      verified: true,
      helpful: 24,
      category: 'excellent',
      tags: ['Service', 'Cleanliness', 'View', 'Staff']
    },
    {
      id: '2',
      guestName: 'Marco Silva',
      roomType: 'Deluxe Room',
      rating: 4,
      title: 'Great Stay with Minor Issues',
      comment: 'Overall a very pleasant experience. The room was comfortable and the location is perfect. The only issue was the WiFi was a bit slow in the evenings, but the staff was quick to address it when we mentioned it.',
      date: '2025-07-12',
      verified: true,
      helpful: 18,
      category: 'good',
      tags: ['Location', 'Comfort', 'WiFi']
    },
    {
      id: '3',
      guestName: 'Jennifer Liu',
      roomType: 'Standard Room',
      rating: 5,
      title: 'Perfect for Business Travel',
      comment: 'Stayed here for a business conference. The business center was well-equipped, the room was quiet for calls, and the breakfast was excellent. Check-in and check-out were seamless. Highly recommended for business travelers.',
      date: '2025-07-10',
      verified: true,
      helpful: 15,
      category: 'excellent',
      tags: ['Business', 'Breakfast', 'Service']
    },
    {
      id: '4',
      guestName: 'David Chen',
      roomType: 'Suite',
      rating: 5,
      title: 'Luxury at Its Finest',
      comment: 'Celebrated our anniversary here and it was magical. The suite was spacious and elegantly decorated. The spa treatment was incredible, and the restaurant served the best meal we had in the city. Every detail was perfect.',
      date: '2025-07-08',
      verified: true,
      helpful: 31,
      category: 'excellent',
      tags: ['Anniversary', 'Spa', 'Restaurant', 'Luxury']
    },
    {
      id: '5',
      guestName: 'Anna Kowalski',
      roomType: 'Deluxe Room',
      rating: 3,
      title: 'Average Experience',
      comment: 'The room was clean and the staff was friendly, but for the price point, I expected more. The air conditioning was quite loud, and the bathroom could use some updates. The location is good though.',
      date: '2025-07-05',
      verified: true,
      helpful: 8,
      category: 'average',
      tags: ['Price', 'AC', 'Bathroom']
    },
    {
      id: '6',
      guestName: 'Robert Johnson',
      roomType: 'Premium Suite',
      rating: 5,
      title: 'Exceeded All Expectations',
      comment: 'This hotel set a new standard for luxury accommodation. The attention to detail was remarkable - from the welcome amenities to the turndown service. The fitness center was top-notch and the pool area was like a private oasis.',
      date: '2025-07-03',
      verified: true,
      helpful: 27,
      category: 'excellent',
      tags: ['Luxury', 'Fitness', 'Pool', 'Service']
    },
    {
      id: '7',
      guestName: 'Lisa Martinez',
      roomType: 'Standard Room',
      rating: 4,
      title: 'Good Value for Money',
      comment: 'Clean, comfortable room with all the essentials. The hotel is well-maintained and the staff is helpful. Great location for exploring the city. Would stay again for the price point.',
      date: '2025-06-30',
      verified: true,
      helpful: 12,
      category: 'good',
      tags: ['Value', 'Location', 'Clean']
    },
    {
      id: '8',
      guestName: 'Ahmed Hassan',
      roomType: 'Deluxe Room',
      rating: 2,
      title: 'Disappointing Stay',
      comment: 'Unfortunately, our stay did not meet expectations. The room had a musty smell, the elevator was out of order for most of our stay, and room service was very slow. The front desk staff tried to help but the issues were too many.',
      date: '2025-06-28',
      verified: true,
      helpful: 5,
      category: 'poor',
      tags: ['Maintenance', 'Room Service', 'Elevator']
    }
  ]);

  const [activeCategory, setActiveCategory] = useState('all');

  const getStarArray = (rating: number) => {
    return Array(5).fill(0).map((_, i) => i < rating);
  };

  const getCategoryColor = (category: Review['category']) => {
    switch (category) {
      case 'excellent': return 'text-green-500';
      case 'good': return 'text-blue-500';
      case 'average': return 'text-yellow-500';
      case 'poor': return 'text-red-500';
      default: return 'text-muted-foreground';
    }
  };

  const handleMarkHelpful = (reviewId: string) => {
    setReviews(prev => prev.map(review => 
      review.id === reviewId 
        ? { ...review, helpful: review.helpful + 1 }
        : review
    ));
    
    console.log('👍 Review marked as helpful:', reviewId);
    toast({
      title: "Thank you!",
      description: "Your feedback helps other guests.",
    });
  };

  const filteredReviews = activeCategory === 'all' 
    ? reviews 
    : reviews.filter(review => review.category === activeCategory);

  const averageRating = (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1);
  const totalReviews = reviews.length;
  const ratingDistribution = {
    5: reviews.filter(r => r.rating === 5).length,
    4: reviews.filter(r => r.rating === 4).length,
    3: reviews.filter(r => r.rating === 3).length,
    2: reviews.filter(r => r.rating === 2).length,
    1: reviews.filter(r => r.rating === 1).length,
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Customer Reviews</h1>
          <p className="text-muted-foreground">Guest feedback and ratings for Altura</p>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm font-medium">Average Rating</p>
                <div className="flex items-center gap-2">
                  <p className="text-3xl font-bold text-foreground">{averageRating}</p>
                  <div className="flex">
                    {getStarArray(Math.round(parseFloat(averageRating))).map((filled, i) => (
                      <Star 
                        key={i} 
                        className={`w-5 h-5 ${filled ? 'text-luxury-gold fill-current' : 'text-muted-foreground'}`} 
                      />
                    ))}
                  </div>
                </div>
              </div>
              <TrendingUp className="h-8 w-8 text-luxury-gold" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm font-medium">Total Reviews</p>
                <p className="text-3xl font-bold text-foreground">{totalReviews}</p>
              </div>
              <MessageSquare className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm font-medium">5-Star Reviews</p>
                <p className="text-3xl font-bold text-foreground">{ratingDistribution[5]}</p>
              </div>
              <Star className="h-8 w-8 text-luxury-gold" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm font-medium">Verified Reviews</p>
                <p className="text-3xl font-bold text-foreground">{reviews.filter(r => r.verified).length}</p>
              </div>
              <ThumbsUp className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Rating Distribution */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-foreground">Rating Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[5, 4, 3, 2, 1].map((rating) => (
              <div key={rating} className="flex items-center gap-4">
                <div className="flex items-center gap-1 min-w-[60px]">
                  <span className="text-foreground">{rating}</span>
                  <Star className="w-4 h-4 text-luxury-gold fill-current" />
                </div>
                <div className="flex-1 bg-muted rounded-full h-2">
                  <div 
                    className="bg-luxury-gold rounded-full h-2 transition-all"
                    style={{ width: `${(ratingDistribution[rating as keyof typeof ratingDistribution] / totalReviews) * 100}%` }}
                  />
                </div>
                <span className="text-muted-foreground min-w-[40px] text-right">
                  {ratingDistribution[rating as keyof typeof ratingDistribution]}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Reviews Tabs */}
      <Tabs value={activeCategory} onValueChange={setActiveCategory}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="all">All Reviews</TabsTrigger>
          <TabsTrigger value="excellent">Excellent</TabsTrigger>
          <TabsTrigger value="good">Good</TabsTrigger>
          <TabsTrigger value="average">Average</TabsTrigger>
          <TabsTrigger value="poor">Needs Attention</TabsTrigger>
        </TabsList>

        <TabsContent value={activeCategory} className="space-y-6">
          <div className="grid gap-6">
            {filteredReviews.map((review) => (
              <Card key={review.id} className="bg-card border-border">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={review.guestAvatar} alt={review.guestName} />
                        <AvatarFallback className="bg-luxury-gold/10 text-luxury-gold">
                          {review.guestName.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium text-foreground">{review.guestName}</h3>
                          {review.verified && (
                            <Badge variant="outline" className="text-green-500 border-green-500">
                              Verified Stay
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="flex">
                            {getStarArray(review.rating).map((filled, i) => (
                              <Star 
                                key={i} 
                                className={`w-4 h-4 ${filled ? 'text-luxury-gold fill-current' : 'text-muted-foreground'}`} 
                              />
                            ))}
                          </div>
                          <span className="text-sm text-muted-foreground">• {review.roomType}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-muted-foreground">{new Date(review.date).toLocaleDateString()}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <h4 className="font-medium text-foreground">{review.title}</h4>
                    <p className="text-muted-foreground leading-relaxed">{review.comment}</p>
                    
                    <div className="flex items-center justify-between pt-3 border-t border-border">
                      <div className="flex flex-wrap gap-2">
                        {review.tags.map((tag, index) => (
                          <Badge key={index} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                      
                      <div className="flex items-center gap-4">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleMarkHelpful(review.id)}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <ThumbsUp className="w-4 h-4 mr-1" />
                          Helpful ({review.helpful})
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}