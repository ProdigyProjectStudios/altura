import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Play, Pause } from "lucide-react";
import { BRAND_CONFIG, getBrandName, getBrandTagline, getHeroSlides } from "@shared/branding";

interface HeroSlide {
  id: number;
  image: string;
  title: string;
  subtitle: string;
  amenity: string;
}

// Get hero slides from branding configuration
const heroSlides: HeroSlide[] = getHeroSlides();

export default function HeroSection() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [slideDirection, setSlideDirection] = useState<'next' | 'prev'>('next');
  const [isContentVisible, setIsContentVisible] = useState(false);

  const scrollToRooms = () => {
    const element = document.getElementById("rooms");
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  const nextSlide = () => {
    setSlideDirection('next');
    setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
  };

  const prevSlide = () => {
    setSlideDirection('prev');
    setCurrentSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length);
  };

  const goToSlide = (index: number) => {
    setSlideDirection(index > currentSlide ? 'next' : 'prev');
    setCurrentSlide(index);
  };

  const togglePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  // Auto-play functionality
  useEffect(() => {
    if (!isPlaying) return;
    
    const interval = setInterval(() => {
      nextSlide();
    }, 8000); // 8 seconds for better viewing

    return () => clearInterval(interval);
  }, [currentSlide, isPlaying]);

  useEffect(() => {
    setIsContentVisible(false);
    const frame = requestAnimationFrame(() => setIsContentVisible(true));

    return () => cancelAnimationFrame(frame);
  }, [currentSlide]);

  return (
    <section className="relative h-screen flex items-center justify-center overflow-hidden group">
      {/* Background Images with Enhanced Transitions */}
      <div className="absolute inset-0">
        {heroSlides.map((slide, index) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-all duration-1000 ease-out ${
              index === currentSlide 
                ? 'opacity-100 scale-100 z-10' 
                : 'opacity-0 scale-105 z-0'
            }`}
          >
            <div 
              className="absolute inset-0 bg-cover bg-center bg-no-repeat transform transition-transform ease-out"
              style={{
                backgroundImage: `url('${slide.image}')`,
                transform: index === currentSlide ? 'scale(1.05)' : 'scale(1)',
                transitionDuration: '6000ms'
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/20 to-black/60" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/20 via-transparent to-black/20" />
          </div>
        ))}
      </div>

      {/* Content Container with Luxury Typography */}
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20">
        <div
          className={`text-center text-white max-w-6xl mx-auto px-6 sm:px-8 lg:px-12 transition-[opacity,transform] duration-700 ease-out ${
            isContentVisible
              ? "opacity-100 translate-x-0 translate-y-0"
              : `opacity-0 ${slideDirection === "next" ? "translate-x-5" : "-translate-x-5"} translate-y-2`
          }`}
        >
          {/* Luxury Badge */}
          <div className="mb-6">
            <div className="inline-block bg-luxury-gold/20 backdrop-blur-md border border-luxury-gold/40 rounded-full px-8 py-3 text-luxury-gold text-xs sm:text-sm font-medium tracking-[0.3em] uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]">
              {heroSlides[currentSlide]?.amenity || 'Luxury Amenities'}
            </div>
          </div>
          
          {/* Main Title with Consistent Typography */}
          <div className="mb-6 h-40 flex flex-col justify-center">
            <div className="text-luxury-gold text-2xl sm:text-3xl md:text-4xl font-light tracking-[0.1em] mb-4 font-serif h-12 flex items-center justify-center drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)]">
              {heroSlides[currentSlide]?.subtitle || 'Luxury Experience'}
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-thin leading-none tracking-[0.15em] font-serif h-20 flex items-center justify-center">
              <span className="bg-gradient-to-r from-luxury-gold via-yellow-100 to-luxury-gold bg-clip-text text-transparent uppercase drop-shadow-[0_2px_14px_rgba(0,0,0,0.85)]">
                {heroSlides[currentSlide]?.title || 'Welcome'}
              </span>
            </h1>
          </div>
          
          {/* Luxury Tagline */}
          <div className="mb-8">
            <p className="text-lg sm:text-xl md:text-2xl font-light max-w-4xl mx-auto leading-relaxed text-luxury-gold tracking-wide font-serif italic drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)]">
              {getBrandTagline()}
            </p>
          </div>
          
          {/* Luxury Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 justify-center items-center">
            <button 
              onClick={scrollToRooms}
              className="bg-luxury-gold text-black px-10 py-4 text-base sm:text-lg font-semibold rounded-none hover:bg-yellow-400 transition-all duration-500 transform hover:scale-105 hover:shadow-2xl backdrop-blur-sm w-full sm:w-auto min-w-[220px] tracking-[0.1em] uppercase font-sans border-2 border-luxury-gold"
            >
              Explore Suites
            </button>
            <button 
              onClick={() => document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' })}
              className="bg-transparent backdrop-blur-md border-2 border-white/40 text-white px-10 py-4 text-base sm:text-lg font-semibold rounded-none hover:bg-white/10 hover:border-white/60 transition-all duration-500 w-full sm:w-auto min-w-[220px] tracking-[0.1em] uppercase font-sans"
            >
              Reserve Now
            </button>
          </div>
        </div>
      </div>

      <div className="absolute bottom-8 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 text-white">
        <button
          onClick={prevSlide}
          className="hidden sm:grid h-10 w-10 place-items-center border border-white/30 bg-black/15 backdrop-blur-sm transition-colors hover:border-luxury-gold hover:text-luxury-gold"
          aria-label="Previous experience"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-2" aria-label="Hero slides">
          {heroSlides.map((slide, index) => (
            <button
              key={slide.id}
              onClick={() => goToSlide(index)}
              className={`h-1 transition-all duration-300 ${index === currentSlide ? "w-10 bg-luxury-gold" : "w-5 bg-white/50 hover:bg-white"}`}
              aria-label={`Show ${slide.amenity}`}
            />
          ))}
        </div>
        <button
          onClick={togglePlayPause}
          className="grid h-10 w-10 place-items-center border border-white/30 bg-black/15 backdrop-blur-sm transition-colors hover:border-luxury-gold hover:text-luxury-gold"
          aria-label={isPlaying ? "Pause slideshow" : "Play slideshow"}
        >
          {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        </button>
        <button
          onClick={nextSlide}
          className="hidden sm:grid h-10 w-10 place-items-center border border-white/30 bg-black/15 backdrop-blur-sm transition-colors hover:border-luxury-gold hover:text-luxury-gold"
          aria-label="Next experience"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}
