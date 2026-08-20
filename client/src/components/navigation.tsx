import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Menu, X } from "lucide-react";
import { getBrandName } from "@shared/branding";

export default function Navigation() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
    setIsMenuOpen(false);
  };

  // Prevent body scroll when menu is open
  useEffect(() => {
    if (isMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMenuOpen]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 24);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      <nav className={`fixed top-0 w-full z-50 transition-all duration-500 ${
        isScrolled
          ? "bg-background/95 backdrop-blur-xl border-b border-white/10 shadow-[0_10px_30px_rgba(0,0,0,0.22)]"
          : "bg-black/15 backdrop-blur-sm border-b border-transparent"
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex-shrink-0 z-20 relative pr-4">
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">{getBrandName()}</h1>
            </div>
            
            {/* Desktop Navigation */}
            <div className="hidden md:block">
              <div className="ml-10 flex items-baseline space-x-8">
                <button 
                  onClick={() => scrollToSection("rooms")}
                  className="text-foreground hover:text-luxury-gold transition-colors duration-200"
                >
                  Rooms
                </button>
                <button 
                  onClick={() => scrollToSection("amenities")}
                  className="text-foreground hover:text-luxury-gold transition-colors duration-200"
                >
                  Amenities
                </button>
                <button 
                  onClick={() => scrollToSection("about")}
                  className="text-foreground hover:text-luxury-gold transition-colors duration-200"
                >
                  About
                </button>
                <button 
                  onClick={() => scrollToSection("testimonials")}
                  className="text-foreground hover:text-luxury-gold transition-colors duration-200"
                >
                  Reviews
                </button>
                <button 
                  onClick={() => scrollToSection("booking")}
                  className="bg-luxury-gold text-black px-6 py-2 rounded-lg hover:bg-yellow-400 hover:shadow-[0_0_22px_rgba(255,209,0,0.25)] transition-all duration-300"
                >
                  Book Now
                </button>
                <Link 
                  href="/loyalty"
                  className="text-foreground hover:text-luxury-gold transition-colors duration-200"
                >
                  Rewards
                </Link>
                <Link 
                  href="/guest-login"
                  className="text-foreground hover:text-luxury-gold transition-colors duration-200"
                >
                  My Bookings
                </Link>
                <Link 
                  href="/admin-login"
                  className="text-foreground hover:text-luxury-gold transition-colors duration-200"
                >
                  Admin
                </Link>
              </div>
            </div>

            {/* Mobile Navigation Button */}
            <div className="md:hidden z-10 relative">
              <button 
                onClick={() => setIsMenuOpen(true)}
                className="text-foreground hover:text-luxury-gold p-2"
                aria-label="Open menu"
              >
                <Menu className="w-6 h-6" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Side Navigation - Overlay */}
      {isMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-[100] md:hidden"
          onClick={() => setIsMenuOpen(false)}
        />
      )}

      {/* Mobile Side Navigation - Drawer */}
      <div 
        className={`fixed top-0 left-0 h-full w-80 max-w-[85vw] bg-black z-[101] transform transition-transform duration-300 ease-in-out md:hidden ${
          isMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-800">
            <h2 className="text-2xl font-bold text-white">{getBrandName()}</h2>
            <button 
              onClick={() => setIsMenuOpen(false)}
              className="text-white hover:text-luxury-gold p-2"
              aria-label="Close menu"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Navigation Items */}
          <nav className="flex-1 overflow-y-auto py-6">
            <div className="px-4 space-y-1">
              <button 
                onClick={() => scrollToSection("rooms")}
                className="flex items-center w-full text-white hover:text-luxury-gold hover:bg-gray-900 px-4 py-3 rounded-lg text-lg font-medium transition-all duration-200"
              >
                Rooms
              </button>
              <button 
                onClick={() => scrollToSection("amenities")}
                className="flex items-center w-full text-white hover:text-luxury-gold hover:bg-gray-900 px-4 py-3 rounded-lg text-lg font-medium transition-all duration-200"
              >
                Amenities
              </button>
              <button 
                onClick={() => scrollToSection("about")}
                className="flex items-center w-full text-white hover:text-luxury-gold hover:bg-gray-900 px-4 py-3 rounded-lg text-lg font-medium transition-all duration-200"
              >
                About
              </button>
              <button 
                onClick={() => scrollToSection("testimonials")}
                className="flex items-center w-full text-white hover:text-luxury-gold hover:bg-gray-900 px-4 py-3 rounded-lg text-lg font-medium transition-all duration-200"
              >
                Reviews
              </button>
              
              <div className="my-4 border-t border-gray-800" />
              
              <Link 
                href="/loyalty"
                className="flex items-center w-full text-white hover:text-luxury-gold hover:bg-gray-900 px-4 py-3 rounded-lg text-lg font-medium transition-all duration-200"
                onClick={() => setIsMenuOpen(false)}
              >
                Rewards Program
              </Link>
              <Link 
                href="/guest-login"
                className="flex items-center w-full text-white hover:text-luxury-gold hover:bg-gray-900 px-4 py-3 rounded-lg text-lg font-medium transition-all duration-200"
                onClick={() => setIsMenuOpen(false)}
              >
                My Bookings
              </Link>
              <Link 
                href="/admin-login"
                className="flex items-center w-full text-white hover:text-luxury-gold hover:bg-gray-900 px-4 py-3 rounded-lg text-lg font-medium transition-all duration-200"
                onClick={() => setIsMenuOpen(false)}
              >
                Admin Portal
              </Link>
            </div>
          </nav>

          {/* Footer with Book Now */}
          <div className="p-6 border-t border-gray-800">
            <button 
              onClick={() => scrollToSection("booking")}
              className="w-full bg-luxury-gold text-black py-4 rounded-lg text-lg font-medium hover:bg-yellow-500 transition-colors duration-200"
            >
              Book Now
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
