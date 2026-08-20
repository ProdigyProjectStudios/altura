import { Award, MapPin, UserCheck, Leaf } from "lucide-react";

const features = [
  {
    id: "award",
    text: "Award-winning design",
    icon: Award
  },
  {
    id: "location",
    text: "Central location",
    icon: MapPin
  },
  {
    id: "service",
    text: "Personalized service",
    icon: UserCheck
  },
  {
    id: "sustainable",
    text: "Sustainable practices",
    icon: Leaf
  }
];

export default function AboutSection() {
  return (
    <section id="about" className="py-20 bg-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <h2 className="text-4xl md:text-5xl font-light text-white mb-6">
              Experience Unparalleled Luxury
            </h2>
            <p className="text-lg text-gray-300 mb-6 leading-relaxed">
              Altura is a sanctuary of sophisticated comfort in the heart of the city. Our boutique hotel combines timeless elegance with modern amenities to create an unforgettable retreat for discerning travelers.
            </p>
            <p className="text-lg text-gray-300 mb-8 leading-relaxed">
              Each aspect of our property has been thoughtfully designed to provide an atmosphere of tranquility and exclusivity. From our meticulously appointed rooms to our world-class dining experiences, we ensure that every moment of your stay exceeds expectations.
            </p>

            <div className="grid grid-cols-2 gap-6">
              {features.map((feature) => {
                const IconComponent = feature.icon;
                return (
                  <div key={feature.id} className="flex items-center">
                    <IconComponent className="w-5 h-5 text-luxury-gold mr-3" />
                    <span className="text-white">{feature.text}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div>
            <img 
              src="https://images.unsplash.com/photo-1564501049412-61c2a3083791?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=800&h=600" 
              alt="Luxury hotel rooftop pool" 
              className="rounded-2xl shadow-lg w-full h-auto"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
