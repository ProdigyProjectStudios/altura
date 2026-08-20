import { Quote } from "lucide-react";

const testimonials = [
  {
    id: "emily",
    content: "From the moment we arrived, the attention to detail was impeccable. The penthouse suite offered breathtaking views, and the staff anticipated our every need. This was truly a five-star experience from start to finish.",
    name: "Emily Johnson",
    location: "New York, USA",
    initials: "EJ"
  },
  {
    id: "carlos",
    content: "Altura exemplifies modern luxury. The design is stunning yet comfortable, and the rooftop pool is an absolute gem. The concierge arranged a perfect anniversary dinner for us. We can't wait to return.",
    name: "Carlos & Maria Rodriguez",
    location: "Madrid, Spain",
    initials: "CM"
  },
  {
    id: "james",
    content: "As someone who travels frequently for business, I've stayed in many luxury hotels worldwide. What sets Altura apart is their genuine commitment to service excellence. The rooms are immaculate, the location is perfect, and the staff remembers your preferences.",
    name: "James Wilson",
    location: "London, UK",
    initials: "JW"
  }
];

export default function TestimonialsSection() {
  return (
    <section id="testimonials" className="py-20 bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-light text-white mb-4">
            Guest Experiences
          </h2>
          <p className="text-xl text-gray-300 max-w-2xl mx-auto">
            Hear what our guests have to say about their stay at Altura.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {testimonials.map((testimonial) => (
            <div key={testimonial.id} className="bg-black border border-gray-800 p-8 rounded-2xl">
              <div className="mb-6">
                <Quote className="w-8 h-8 text-luxury-gold" />
              </div>
              <p className="text-gray-300 mb-6 leading-relaxed">
                {testimonial.content}
              </p>
              <div className="flex items-center">
                <div className="w-12 h-12 bg-luxury-gold rounded-full flex items-center justify-center mr-4">
                  <span className="text-black font-medium">{testimonial.initials}</span>
                </div>
                <div>
                  <h4 className="font-medium text-white">{testimonial.name}</h4>
                  <p className="text-gray-400 text-sm">{testimonial.location}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
