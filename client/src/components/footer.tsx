import { Facebook, Instagram, Twitter, Linkedin } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-charcoal text-white py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h3 className="text-2xl font-bold mb-4">Altura</h3>
          <p className="text-gray-400 mb-6">Elevating hospitality to new heights</p>
          <div className="flex justify-center space-x-6 mb-6">
            <a 
              href="#" 
              className="text-gray-400 hover:text-luxury-gold transition-colors duration-200"
              aria-label="Facebook"
            >
              <Facebook className="w-6 h-6" />
            </a>
            <a 
              href="#" 
              className="text-gray-400 hover:text-luxury-gold transition-colors duration-200"
              aria-label="Instagram"
            >
              <Instagram className="w-6 h-6" />
            </a>
            <a 
              href="#" 
              className="text-gray-400 hover:text-luxury-gold transition-colors duration-200"
              aria-label="Twitter"
            >
              <Twitter className="w-6 h-6" />
            </a>
            <a 
              href="#" 
              className="text-gray-400 hover:text-luxury-gold transition-colors duration-200"
              aria-label="LinkedIn"
            >
              <Linkedin className="w-6 h-6" />
            </a>
          </div>
          <p className="text-gray-500 text-sm">© 2024 Altura. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
