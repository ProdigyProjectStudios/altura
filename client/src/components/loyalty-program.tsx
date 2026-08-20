import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Award, Star, Gift, Calendar, CreditCard, Crown, Gem, Trophy } from "lucide-react";

interface LoyaltyStats {
  currentPoints: number;
  nextTierPoints: number;
  currentTier: 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
  totalStays: number;
  totalSpent: number;
  memberSince: string;
}

interface Reward {
  id: string;
  title: string;
  description: string;
  points: number;
  category: 'room' | 'dining' | 'spa' | 'experience';
  icon: React.ReactNode;
  available: boolean;
}

export default function LoyaltyProgram() {
  const [activeTab, setActiveTab] = useState("overview");
  const { toast } = useToast();
  
  // Make loyaltyStats state so we can update points
  const [loyaltyStats, setLoyaltyStats] = useState<LoyaltyStats>({
    currentPoints: 2850,
    nextTierPoints: 5000,
    currentTier: 'Silver',
    totalStays: 8,
    totalSpent: 3200,
    memberSince: 'March 2024'
  });

  const tierBenefits = {
    Bronze: {
      icon: <Award className="w-5 h-5 text-amber-600" />,
      color: 'text-amber-600',
      bgColor: 'bg-card dark:bg-card',
      borderColor: 'border-amber-200 dark:border-amber-800',
      benefits: ['5% discount on stays', 'Welcome amenity', 'Standard WiFi']
    },
    Silver: {
      icon: <Star className="w-5 h-5 text-gray-500" />,
      color: 'text-gray-500',
      bgColor: 'bg-card dark:bg-card',
      borderColor: 'border-gray-200 dark:border-gray-800',
      benefits: ['10% discount on stays', 'Room upgrade (subject to availability)', 'Premium WiFi', 'Late checkout (2 PM)']
    },
    Gold: {
      icon: <Crown className="w-5 h-5 text-yellow-500" />,
      color: 'text-yellow-500',
      bgColor: 'bg-card dark:bg-card',
      borderColor: 'border-yellow-200 dark:border-yellow-800',
      benefits: ['15% discount on stays', 'Guaranteed room upgrade', 'Executive lounge access', 'Spa credit (€50)', 'Early check-in']
    },
    Platinum: {
      icon: <Gem className="w-5 h-5 text-purple-500" />,
      color: 'text-purple-500',
      bgColor: 'bg-card dark:bg-card',
      borderColor: 'border-purple-200 dark:border-purple-800',
      benefits: ['20% discount on stays', 'Suite upgrade guaranteed', 'Personal concierge', 'Airport transfers', 'Spa credit (€100)', 'Private dining options']
    }
  };

  const rewards: Reward[] = [
    {
      id: '1',
      title: 'Free Night Stay',
      description: 'One complimentary night in a Standard Room',
      points: 5000,
      category: 'room',
      icon: <Calendar className="w-5 h-5" />,
      available: false
    },
    {
      id: '2',
      title: 'Spa Treatment',
      description: '60-minute luxury massage or facial',
      points: 2000,
      category: 'spa',
      icon: <Star className="w-5 h-5" />,
      available: true
    },
    {
      id: '3',
      title: 'Dining Credit',
      description: '€50 credit for our restaurant',
      points: 1500,
      category: 'dining',
      icon: <Gift className="w-5 h-5" />,
      available: true
    },
    {
      id: '4',
      title: 'Room Upgrade',
      description: 'Upgrade to next room category',
      points: 3000,
      category: 'room',
      icon: <Crown className="w-5 h-5" />,
      available: false
    },
    {
      id: '5',
      title: 'City Experience',
      description: 'Private guided city tour for two',
      points: 4000,
      category: 'experience',
      icon: <Trophy className="w-5 h-5" />,
      available: false
    },
    {
      id: '6',
      title: 'Welcome Amenity',
      description: 'Premium welcome package with local treats',
      points: 800,
      category: 'room',
      icon: <Gift className="w-5 h-5" />,
      available: true
    }
  ];

  const currentTierInfo = tierBenefits[loyaltyStats.currentTier];
  const progressToNext = (loyaltyStats.currentPoints / loyaltyStats.nextTierPoints) * 100;

  const redeemReward = (rewardId: string) => {
    console.log(`🎁 Redeeming reward: ${rewardId}`);
    const reward = rewards.find(r => r.id === rewardId);
    if (reward && reward.available && loyaltyStats.currentPoints >= reward.points) {
      // Deduct points from user's account
      setLoyaltyStats(prev => ({
        ...prev,
        currentPoints: prev.currentPoints - reward.points
      }));
      
      console.log(`✅ Points deducted: ${reward.points}. New balance: ${loyaltyStats.currentPoints - reward.points}`);
      
      toast({
        title: "Reward Redeemed!",
        description: `Successfully redeemed: ${reward.title}. ${reward.points} points deducted.`,
      });
    } else if (!reward?.available) {
      toast({
        title: "Insufficient Points",
        description: `You need ${reward?.points} points to redeem this reward.`,
        variant: "destructive",
      });
    }
  };

  const handleBookWithPoints = () => {
    console.log(`🏨 Book with Points clicked`);
    toast({
      title: "Booking with Points",
      description: "Redirecting to booking page with points payment option...",
    });
    // Simulate redirect to booking page
    setTimeout(() => {
      window.location.href = '/?payment=points';
    }, 1500);
  };

  const handleTransferPoints = () => {
    console.log(`📤 Transfer Points clicked`);
    
    // Simulate points transfer functionality
    const transferAmount = 500; // Example transfer amount
    const recipientEmail = "friend@example.com"; // Example recipient
    
    if (loyaltyStats.currentPoints >= transferAmount) {
      setLoyaltyStats(prev => ({
        ...prev,
        currentPoints: prev.currentPoints - transferAmount
      }));
      
      toast({
        title: "Points Transferred",
        description: `Successfully transferred ${transferAmount} points to ${recipientEmail}`,
      });
      
      console.log(`✅ Transferred ${transferAmount} points to ${recipientEmail}`);
    } else {
      toast({
        title: "Insufficient Points",
        description: `You need at least ${transferAmount} points to transfer.`,
        variant: "destructive",
      });
    }
  };

  const handleGiftPoints = () => {
    console.log(`🎁 Gift Points clicked`);
    
    // Simulate gifting points functionality
    const giftAmount = 300; // Example gift amount
    const recipientName = "John Doe"; // Example recipient
    
    if (loyaltyStats.currentPoints >= giftAmount) {
      setLoyaltyStats(prev => ({
        ...prev,
        currentPoints: prev.currentPoints - giftAmount
      }));
      
      toast({
        title: "Points Gifted",
        description: `Successfully gifted ${giftAmount} points to ${recipientName}`,
      });
      
      console.log(`🎁 Gifted ${giftAmount} points to ${recipientName}`);
    } else {
      toast({
        title: "Insufficient Points",
        description: `You need at least ${giftAmount} points to gift.`,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-4xl font-light text-foreground mb-2">Altura Elite Program</h1>
        <p className="text-muted-foreground">Exclusive rewards for our valued guests</p>
      </div>

      {/* Current Status */}
      <Card className={`${currentTierInfo.bgColor} border-2 ${currentTierInfo.borderColor}`}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {currentTierInfo.icon}
              <div>
                <CardTitle className={`${currentTierInfo.color} text-2xl`}>
                  {loyaltyStats.currentTier} Member
                </CardTitle>
                <p className="text-muted-foreground">Member since {loyaltyStats.memberSince}</p>
              </div>
            </div>
            <Badge variant="outline" className={`${currentTierInfo.color} border-current`}>
              {loyaltyStats.currentPoints} Points
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-muted-foreground">Progress to Gold</span>
              <span className="text-foreground">{loyaltyStats.currentPoints} / {loyaltyStats.nextTierPoints} points</span>
            </div>
            <Progress value={progressToNext} className="h-2" />
            <p className="text-sm text-muted-foreground mt-1">
              {loyaltyStats.nextTierPoints - loyaltyStats.currentPoints} points until Gold status
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-foreground">{loyaltyStats.totalStays}</div>
              <div className="text-sm text-muted-foreground">Total Stays</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-foreground">€{loyaltyStats.totalSpent.toLocaleString()}</div>
              <div className="text-sm text-muted-foreground">Total Spent</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-luxury-gold">{loyaltyStats.currentPoints}</div>
              <div className="text-sm text-muted-foreground">Available Points</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-500">5</div>
              <div className="text-sm text-muted-foreground">Redeemed Rewards</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="rewards">Rewards</TabsTrigger>
          <TabsTrigger value="tiers">Tiers</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Current Benefits */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-foreground">Your Current Benefits</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3">
                {currentTierInfo.benefits.map((benefit, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-luxury-gold rounded-full"></div>
                    <span className="text-foreground">{benefit}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-foreground">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Button 
                onClick={handleBookWithPoints}
                className="bg-luxury-gold text-black hover:bg-luxury-gold/90"
              >
                <Calendar className="w-4 h-4 mr-2" />
                Book with Points
              </Button>
              <Button 
                onClick={handleTransferPoints}
                variant="outline" 
                className="border-border"
              >
                <CreditCard className="w-4 h-4 mr-2" />
                Transfer Points
              </Button>
              <Button 
                onClick={handleGiftPoints}
                variant="outline" 
                className="border-border"
              >
                <Gift className="w-4 h-4 mr-2" />
                Gift Points
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="rewards" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {rewards.map((reward) => {
              const canAfford = loyaltyStats.currentPoints >= reward.points;
              const isAvailable = reward.available && canAfford;
              
              return (
                <Card key={reward.id} className="bg-card border-border">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {reward.icon}
                        <CardTitle className="text-foreground text-lg">{reward.title}</CardTitle>
                      </div>
                      <Badge variant="outline" className="text-luxury-gold border-luxury-gold">
                        {reward.points} pts
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-muted-foreground text-sm">{reward.description}</p>
                    <Button
                      onClick={() => redeemReward(reward.id)}
                      disabled={!isAvailable}
                      className="w-full bg-luxury-gold text-black hover:bg-luxury-gold/90 disabled:bg-muted disabled:text-muted-foreground"
                    >
                      {isAvailable ? 'Redeem Now' : canAfford ? 'Not Available' : 'Not Enough Points'}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="tiers" className="space-y-6">
          <div className="grid gap-6">
            {Object.entries(tierBenefits).map(([tier, info]) => (
              <Card 
                key={tier} 
                className={`${info.bgColor} border-2 ${info.borderColor} ${
                  tier === loyaltyStats.currentTier ? 'ring-2 ring-luxury-gold' : ''
                }`}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {info.icon}
                      <CardTitle className={`${info.color} text-xl`}>{tier}</CardTitle>
                    </div>
                    {tier === loyaltyStats.currentTier && (
                      <Badge className="bg-luxury-gold text-black">Current Tier</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-2">
                    {info.benefits.map((benefit, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-current rounded-full opacity-60"></div>
                        <span className="text-foreground">{benefit}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="history" className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-foreground">Points History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { date: '2025-07-15', description: 'Stay at Altura', points: '+450', type: 'earned' },
                  { date: '2025-07-10', description: 'Dining credit redeemed', points: '-1500', type: 'redeemed' },
                  { date: '2025-06-20', description: 'Stay at Altura', points: '+380', type: 'earned' },
                  { date: '2025-06-15', description: 'Spa treatment redeemed', points: '-2000', type: 'redeemed' },
                  { date: '2025-05-28', description: 'Stay at Altura', points: '+520', type: 'earned' },
                ].map((transaction, index) => (
                  <div key={index} className="flex items-center justify-between py-3 border-b border-border last:border-0">
                    <div>
                      <p className="text-foreground font-medium">{transaction.description}</p>
                      <p className="text-sm text-muted-foreground">{transaction.date}</p>
                    </div>
                    <div className={`font-medium ${
                      transaction.type === 'earned' ? 'text-green-500' : 'text-red-500'
                    }`}>
                      {transaction.points}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}