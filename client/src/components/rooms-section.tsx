import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Bed, Maximize, ShowerHead, Car, Bell, Waves } from "lucide-react";

const rooms = [
  {
    id: "standard",
    title: "Standard Room",
    price: "From €250/night",
    description: "Elegant comfort with premium amenities in our beautifully appointed standard rooms.",
    image: "https://images.unsplash.com/photo-1590490360182-c33d57733427?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=800&h=600",
    bedType: "King Bed",
    size: "35m²",
    feature: "Rainfall ShowerHead",
    icon: ShowerHead
  },
  {
    id: "suite",
    title: "Luxury Suite",
    price: "From €450/night",
    description: "Generous living space with separate bedroom and stunning city views.",
    image: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=800&h=600",
    bedType: "King Bed",
    size: "60m²",
    feature: "Butler Service",
    icon: Bell
  },
  {
    id: "penthouse",
    title: "Penthouse",
    price: "From €850/night",
    description: "Ultimate luxury with panoramic views, private terrace, and exclusive amenities.",
    image: "https://images.unsplash.com/photo-1571896349842-33c89424de2d?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=800&h=600",
    bedType: "King Bed",
    size: "120m²",
    feature: "Private Jacuzzi",
    icon: Waves
  }
];

export default function RoomsSection() {
  const scrollToBooking = () => {
    const element = document.getElementById("booking");
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section id="rooms" className="py-20 bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-light text-foreground mb-4">
            Exceptional Accommodations
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Choose from our selection of thoughtfully designed spaces.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {rooms.map((room) => {
            const IconComponent = room.icon;
            return (
              <Card key={room.id} className="bg-card rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300 border border-border">
                <img 
                  src={room.image} 
                  alt={room.title}
                  className="w-full h-64 object-cover"
                />
                <CardContent className="p-8">
                  <h3 className="text-2xl font-medium mb-2 text-foreground">{room.title}</h3>
                  <p className="text-luxury-gold text-xl font-medium mb-4">{room.price}</p>
                  <p className="text-muted-foreground mb-6">{room.description}</p>
                  
                  <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Bed className="w-4 h-4 mr-2" />
                      <span>{room.bedType}</span>
                    </div>
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Maximize className="w-4 h-4 mr-2" />
                      <span>{room.size}</span>
                    </div>
                    <div className="flex items-center text-sm text-muted-foreground">
                      <IconComponent className="w-4 h-4 mr-2" />
                      <span>{room.feature}</span>
                    </div>
                  </div>
                  
                  <Button 
                    onClick={scrollToBooking}
                    className="w-full bg-foreground text-background py-3 rounded-lg hover:bg-muted-foreground transition-colors duration-200"
                  >
                    Book Now
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
