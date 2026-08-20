import { 
  Waves, 
  Heart, 
  Utensils, 
  Bell, 
  Dumbbell, 
  Wifi, 
  Car, 
  Wine 
} from "lucide-react";

const amenities = [
  {
    id: "pool",
    title: "Rooftop Pool",
    description: "Infinity pool with panoramic views of the city skyline.",
    icon: Waves
  },
  {
    id: "spa",
    title: "Luxury Spa",
    description: "Rejuvenate with our signature treatments and wellness therapies.",
    icon: Heart
  },
  {
    id: "dining",
    title: "Fine Dining",
    description: "Michelin-starred restaurant offering exquisite culinary experiences.",
    icon: Utensils
  },
  {
    id: "concierge",
    title: "24/7 Concierge",
    description: "Personalized service tailored to exceed your expectations.",
    icon: Bell
  },
  {
    id: "fitness",
    title: "Fitness Center",
    description: "State-of-the-art equipment and personal training sessions.",
    icon: Dumbbell
  },
  {
    id: "wifi",
    title: "High-Speed WiFi",
    description: "Complimentary premium internet access throughout the property.",
    icon: Wifi
  },
  {
    id: "transfer",
    title: "Airport Transfer",
    description: "Luxury transportation service to and from the airport.",
    icon: Car
  },
  {
    id: "bar",
    title: "Exclusive Bar",
    description: "Craft cocktails and rare spirits in an intimate atmosphere.",
    icon: Wine
  }
];

export default function AmenitiesSection() {
  return (
    <section id="amenities" className="py-20 bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-light text-white mb-4">
            Exclusive Amenities
          </h2>
          <p className="text-xl text-gray-300 max-w-2xl mx-auto">
            Indulge in our carefully curated selection of premium amenities.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {amenities.map((amenity) => {
            const IconComponent = amenity.icon;
            return (
              <div key={amenity.id} className="text-center group">
                <div className="bg-gray-900 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-luxury-gold transition-colors duration-300">
                  <IconComponent className="w-8 h-8 text-white group-hover:text-black transition-colors duration-300" />
                </div>
                <h3 className="text-xl font-medium mb-2 text-white">{amenity.title}</h3>
                <p className="text-gray-400">{amenity.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
