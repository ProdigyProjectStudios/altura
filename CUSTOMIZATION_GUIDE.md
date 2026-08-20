# 🎨 White-Label Customization Guide

## Quick Start for Buyers

This luxury hotel booking platform is fully white-labeled and ready for your brand. Here's how to customize it:

### 1. 🏷️ Brand Identity (5 minutes)

Edit `shared/branding.ts` to customize:

```typescript
export const BRAND_CONFIG = {
  name: "Your Hotel Name",
  tagline: "Your luxury tagline here", 
  phone: "+1-YOUR-NUMBER",
  email: "reservations@yourhotel.com",
  address: "Your hotel address",
  currency: "$", // or €, £, etc.
}
```

### 2. 🖼️ Hero Images & Content (10 minutes)

Replace the hero section images and text in `shared/branding.ts`:

```typescript
hero: {
  slides: [
    {
      image: "your-luxury-hotel-image-url.jpg",
      title: "Your Unique Selling Point",
      subtitle: "Welcome to [Your Brand]",
      amenity: "Your Key Amenity"
    }
    // Add 3-4 slides showcasing your best features
  ]
}
```

**Image Requirements:**
- High-resolution (1920x1080 or better)
- Professional luxury hotel photography
- Landscape orientation
- JPG/PNG format

### 3. 🤖 AI Assistant (5 minutes)

Customize the AI chat in `shared/branding.ts`:

```typescript
ai: {
  name: "Your Assistant Name",
  welcomeMessage: "Welcome to [Your Hotel]...",
  systemPrompt: "Update with your hotel's specific details, rates, amenities"
}
```

### 4. 🎨 Color Scheme (Optional - 15 minutes)

To match your brand colors, edit `shared/branding.ts`:

```typescript
theme: {
  primary: "hsl(210, 89%, 70%)", // Your brand color
  primaryRgb: "127, 200, 229", // RGB values
}
```

Then update `client/src/index.css` to apply the new colors throughout.

### 5. 📱 Contact & Social (2 minutes)

Update contact information and social media links in `shared/branding.ts`:

```typescript
social: {
  facebook: "your-facebook-url",
  instagram: "your-instagram-url",
  // etc.
}
```

### 6. 🏨 Room Data (Production Setup)

For production, replace the demo room data:

1. **Option A: Use Memory Storage** (Included)
   - Edit demo data in `server/storage.ts`
   - Perfect for immediate deployment

2. **Option B: Connect Database** (Recommended)
   - Add `DATABASE_URL` environment variable
   - System automatically switches to PostgreSQL
   - Upload your room inventory via admin dashboard

### 7. 🔧 Advanced Customizations

#### Logo & Favicon
- Replace favicon: `client/public/favicon.ico`
- Add logo images to `client/public/`
- Update references in components

#### Custom Styling
- Main styles: `client/src/index.css`
- Component styles: Individual component files
- Tailwind config: `tailwind.config.ts`

#### Email Templates
- Booking confirmations: `server/email/` (create as needed)
- Notification settings: Environment variables

#### Payment Integration
- Stripe/PayPal setup: Add to booking flow
- Environment variables for API keys

## 🚀 What Buyers Get

### ✅ Immediate Business Value
- **Professional luxury hotel website** - Launch in 24 hours
- **Complete booking system** - Accept reservations immediately  
- **Admin dashboard** - Manage rooms, bookings, staff, reviews
- **Guest portal** - Customer self-service
- **AI customer support** - 24/7 automated assistance
- **Mobile responsive** - Perfect on all devices
- **Enterprise features** - Loyalty program, analytics, reporting

### ✅ Technical Excellence
- **Modern React 19** - Latest technology stack
- **TypeScript** - Type-safe, maintainable code
- **Memory + Database** - Flexible storage options
- **Real AI integration** - OpenAI-powered chat
- **Production ready** - Tested, optimized, secure
- **White-label ready** - Easy rebranding system

### ✅ Revenue Ready
- **Booking system** - Start taking reservations
- **Payment ready** - Easy Stripe/PayPal integration
- **SEO optimized** - Built for search rankings
- **Analytics ready** - Track performance metrics
- **Loyalty program** - Increase customer retention
- **Staff management** - Operational efficiency

## 🎯 Perfect For

- **Hotel owners** - Boutique to mid-size properties
- **Property managers** - Multiple location management  
- **Developers** - White-label SaaS offering
- **Agencies** - Client hotel websites
- **Entrepreneurs** - Hospitality business ventures

## 💰 Expected Customization Time

- **Basic rebrand**: 30 minutes
- **Full customization**: 2-4 hours
- **Database setup**: 1-2 hours
- **Payment integration**: 2-3 hours

**Total time to launch**: 4-8 hours maximum

## 🛠️ Technical Requirements

- Node.js 18+ (included in deployment)
- OpenAI API key (for AI chat)
- Optional: PostgreSQL database
- Optional: Stripe/PayPal for payments

## 📞 Support

The codebase is self-documenting with:
- Comprehensive comments
- TypeScript type safety
- Modular architecture
- Clear file organization

All major customization points are centralized in `shared/branding.ts` for maximum simplicity.

---

**Ready to customize? Start with `shared/branding.ts` and you'll have your branded luxury hotel website in minutes!**