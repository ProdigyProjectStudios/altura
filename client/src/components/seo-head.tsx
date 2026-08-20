import { useEffect } from 'react';
import { BRAND_CONFIG } from '@shared/branding';

interface SEOHeadProps {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  url?: string;
  type?: 'website' | 'article' | 'product';
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  section?: string;
  tags?: string[];
  price?: number;
  currency?: string;
  availability?: 'InStock' | 'OutOfStock' | 'PreOrder';
  rating?: {
    value: number;
    count: number;
  };
}

export function SEOHead({
  title,
  description,
  keywords,
  image,
  url,
  type = 'website',
  publishedTime,
  modifiedTime,
  author,
  section,
  tags,
  price,
  currency,
  availability,
  rating
}: SEOHeadProps) {
  useEffect(() => {
    // Set document title
    const fullTitle = title 
      ? `${title} | ${BRAND_CONFIG.name}` 
      : `${BRAND_CONFIG.seo.title} | Luxury Hotel Booking`;
    document.title = fullTitle;

    // Create or update meta tags
    const setMetaTag = (name: string, content: string, property?: boolean) => {
      const selector = property ? `meta[property="${name}"]` : `meta[name="${name}"]`;
      let meta = document.querySelector(selector) as HTMLMetaElement;
      
      if (!meta) {
        meta = document.createElement('meta');
        if (property) {
          meta.setAttribute('property', name);
        } else {
          meta.setAttribute('name', name);
        }
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', content);
    };

    // Basic meta tags
    setMetaTag('description', description || BRAND_CONFIG.seo.description);
    setMetaTag('keywords', keywords || BRAND_CONFIG.seo.keywords);
    setMetaTag('author', author || BRAND_CONFIG.name);
    
    // Open Graph tags
    setMetaTag('og:title', fullTitle, true);
    setMetaTag('og:description', description || BRAND_CONFIG.seo.description, true);
    setMetaTag('og:type', type, true);
    setMetaTag('og:site_name', BRAND_CONFIG.name, true);
    setMetaTag('og:locale', 'en_US', true);
    
    if (url) {
      setMetaTag('og:url', url, true);
      setMetaTag('canonical', url);
    }
    
    if (image) {
      setMetaTag('og:image', image, true);
      setMetaTag('og:image:alt', fullTitle, true);
      setMetaTag('og:image:width', '1200', true);
      setMetaTag('og:image:height', '630', true);
    }

    // Twitter Card tags
    setMetaTag('twitter:card', image ? 'summary_large_image' : 'summary');
    setMetaTag('twitter:title', fullTitle);
    setMetaTag('twitter:description', description || BRAND_CONFIG.seo.description);
    if (image) {
      setMetaTag('twitter:image', image);
    }

    // Article specific tags
    if (type === 'article') {
      if (publishedTime) {
        setMetaTag('article:published_time', publishedTime, true);
      }
      if (modifiedTime) {
        setMetaTag('article:modified_time', modifiedTime, true);
      }
      if (author) {
        setMetaTag('article:author', author, true);
      }
      if (section) {
        setMetaTag('article:section', section, true);
      }
      if (tags && tags.length > 0) {
        tags.forEach(tag => {
          const tagMeta = document.createElement('meta');
          tagMeta.setAttribute('property', 'article:tag');
          tagMeta.setAttribute('content', tag);
          document.head.appendChild(tagMeta);
        });
      }
    }

    // Product specific tags (for rooms)
    if (type === 'product' && price && currency) {
      setMetaTag('product:price:amount', price.toString(), true);
      setMetaTag('product:price:currency', currency, true);
      if (availability) {
        setMetaTag('product:availability', availability, true);
      }
    }

    // Schema.org structured data
    const schemaData = createSchemaData({
      title: fullTitle,
      description: description || BRAND_CONFIG.seo.description,
      image,
      url,
      type,
      price,
      currency,
      availability,
      rating
    });

    // Remove existing schema script
    const existingSchema = document.querySelector('script[type="application/ld+json"]');
    if (existingSchema) {
      existingSchema.remove();
    }

    // Add new schema script
    const schemaScript = document.createElement('script');
    schemaScript.type = 'application/ld+json';
    schemaScript.textContent = JSON.stringify(schemaData);
    document.head.appendChild(schemaScript);

  }, [title, description, keywords, image, url, type, publishedTime, modifiedTime, author, section, tags, price, currency, availability, rating]);

  return null;
}

function createSchemaData(props: any) {
  const baseSchema = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    "name": BRAND_CONFIG.name,
    "description": BRAND_CONFIG.seo.description,
    "url": typeof window !== 'undefined' ? window.location.origin : '',
    "telephone": BRAND_CONFIG.phone,
    "email": BRAND_CONFIG.email,
    "address": {
      "@type": "PostalAddress",
      "streetAddress": BRAND_CONFIG.address,
      "addressLocality": "Metropolitan City",
      "addressCountry": "US"
    },
    "geo": {
      "@type": "GeoCoordinates",
      "latitude": "40.7128",
      "longitude": "-74.0060"
    },
    "priceRange": "€€€€",
    "starRating": {
      "@type": "Rating",
      "ratingValue": "5"
    },
    "amenityFeature": [
      {
        "@type": "LocationFeatureSpecification",
        "name": "Free WiFi",
        "value": true
      },
      {
        "@type": "LocationFeatureSpecification", 
        "name": "Swimming Pool",
        "value": true
      },
      {
        "@type": "LocationFeatureSpecification",
        "name": "Spa",
        "value": true
      },
      {
        "@type": "LocationFeatureSpecification",
        "name": "Restaurant",
        "value": true
      },
      {
        "@type": "LocationFeatureSpecification",
        "name": "24-hour Room Service",
        "value": true
      }
    ],
    "hasMap": "https://maps.google.com",
    "openingHours": "Mo-Su 00:00-24:00",
    "image": props.image || `${typeof window !== 'undefined' ? window.location.origin : ''}/og-image.jpg`,
    "sameAs": [
      BRAND_CONFIG.social.facebook,
      BRAND_CONFIG.social.instagram,
      BRAND_CONFIG.social.twitter,
      BRAND_CONFIG.social.linkedin
    ]
  };

  // Add product schema for room pages
  if (props.type === 'product' && props.price) {
    return {
      "@context": "https://schema.org",
      "@type": "Product",
      "name": props.title,
      "description": props.description,
      "image": props.image,
      "brand": {
        "@type": "Brand",
        "name": BRAND_CONFIG.name
      },
      "offers": {
        "@type": "Offer",
        "price": props.price,
        "priceCurrency": props.currency || BRAND_CONFIG.currency,
        "availability": `https://schema.org/${props.availability || 'InStock'}`,
        "seller": {
          "@type": "Organization",
          "name": BRAND_CONFIG.name
        }
      },
      "aggregateRating": props.rating ? {
        "@type": "AggregateRating",
        "ratingValue": props.rating.value,
        "reviewCount": props.rating.count
      } : undefined
    };
  }

  return baseSchema;
}

// Pre-defined SEO configurations for different pages
export const seoConfigs = {
  home: {
    title: "Luxury Hotel Booking - Premium Accommodations",
    description: `Book your luxury stay at ${BRAND_CONFIG.name}. Experience world-class amenities, premium suites, spa services, fine dining, and exceptional hospitality in the heart of the city.`,
    keywords: "luxury hotel, premium accommodation, luxury suites, spa hotel, fine dining, city center hotel, 5-star hotel, boutique hotel",
    type: 'website' as const
  },
  
  rooms: {
    title: "Luxury Hotel Rooms & Suites - Premium Accommodations",
    description: `Discover our exquisite collection of luxury rooms and suites at ${BRAND_CONFIG.name}. From elegant standard rooms to opulent penthouse suites, each space is designed for ultimate comfort and sophistication.`,
    keywords: "luxury hotel rooms, premium suites, penthouse suite, luxury accommodation, hotel rooms, five-star rooms",
    type: 'website' as const
  },

  booking: {
    title: "Book Your Luxury Stay - Secure Hotel Reservations",
    description: `Book your luxury accommodation at ${BRAND_CONFIG.name}. Secure online reservations, instant confirmation, and best rate guarantee. Experience unparalleled luxury and service.`,
    keywords: "hotel booking, luxury hotel reservation, book hotel online, secure booking, instant confirmation",
    type: 'website' as const
  },

  about: {
    title: "About Us - Luxury Hospitality Excellence",
    description: `Learn about ${BRAND_CONFIG.name}'s commitment to luxury hospitality. Our story of excellence, premium amenities, world-class service, and dedication to creating unforgettable experiences.`,
    keywords: "luxury hotel about, hospitality excellence, hotel story, premium service, luxury experience",
    type: 'website' as const
  },

  contact: {
    title: "Contact Us - Luxury Hotel Reservations & Inquiries",
    description: `Contact ${BRAND_CONFIG.name} for reservations, inquiries, or special requests. Our dedicated concierge team is available 24/7 to assist with your luxury accommodation needs.`,
    keywords: "hotel contact, luxury hotel phone, hotel reservations, concierge service, hotel inquiries",
    type: 'website' as const
  }
};