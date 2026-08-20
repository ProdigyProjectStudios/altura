# 🛠 ALTURA - Technical Documentation
## Complete Setup & Deployment Guide

---

## 📋 **QUICK START CHECKLIST**

### **Immediate Setup (5 minutes)**
- [ ] Clone/download the project files
- [ ] Install dependencies: `npm install`
- [ ] Start development server: `npm run dev`
- [ ] Access at `http://localhost:5000`

### **Production Setup (15 minutes)**
- [ ] Set up Stripe account and get API keys
- [ ] Configure database (Supabase recommended)
- [ ] Set environment variables
- [ ] Deploy to hosting platform
- [ ] Test booking and payment flow

---

## 🏗 **SYSTEM ARCHITECTURE**

### **Technology Stack**
```
Frontend:
├── React 19 with TypeScript
├── Vite (build tool & dev server)
├── Tailwind CSS (styling)
├── Wouter (routing)
├── TanStack Query (data fetching)
├── React Hook Form (forms)
├── Stripe React (payments)
└── Shadcn/ui (UI components)

Backend:
├── Node.js with Express
├── TypeScript
├── Drizzle ORM (database)
├── Stripe (payments)
├── Zod (validation)
└── ESBuild (production bundling)

Database:
├── PostgreSQL (production)
├── Supabase (recommended)
├── In-memory storage (development)
└── Drizzle migrations
```

### **Project Structure**
```
altura/
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Page components
│   │   ├── hooks/          # Custom React hooks
│   │   ├── lib/            # Utilities and helpers
│   │   └── main.tsx        # App entry point
│   └── index.html
├── server/                 # Backend Express application
│   ├── storage.ts          # Database interface
│   ├── routes.ts           # API endpoints
│   └── index.ts            # Server entry point
├── shared/                 # Shared types and schemas
│   ├── schema.ts           # Database schema
│   └── branding.ts         # White-label configuration
├── drizzle/               # Database migrations
└── package.json           # Dependencies and scripts
```

---

## 🔧 **ENVIRONMENT SETUP**

### **Required Environment Variables**
Create a `.env` file in the root directory:

```bash
# Database Configuration
DATABASE_URL="your_postgresql_connection_string"

# Stripe Configuration (Required for payments)
STRIPE_SECRET_KEY="sk_test_..."              # From Stripe Dashboard
VITE_STRIPE_PUBLIC_KEY="pk_test_..."         # From Stripe Dashboard

# OpenAI Configuration (Optional - for AI chat)
OPENAI_API_KEY="sk-..."                      # From OpenAI Dashboard

# Session Secret (Required for production)
SESSION_SECRET="your_random_secret_string"   # Generate random string

# Replit Configuration (Auto-set on Replit)
REPL_ID="your_repl_id"                      # Auto-configured
REPLIT_DOMAINS="your.replit.app"            # Auto-configured
```

### **Getting API Keys**

#### **Stripe Setup** (Required)
1. Go to [Stripe Dashboard](https://dashboard.stripe.com/)
2. Create account or sign in
3. Get your keys from API Keys section:
   - `STRIPE_SECRET_KEY`: Starts with `sk_test_...` or `sk_live_...`
   - `VITE_STRIPE_PUBLIC_KEY`: Starts with `pk_test_...` or `pk_live_...`

#### **OpenAI Setup** (Optional)
1. Go to [OpenAI Platform](https://platform.openai.com/)
2. Create account and get API key
3. Add to environment variables for AI chat functionality

#### **Database Setup** (Production)
1. Create [Supabase](https://supabase.com/) account (recommended)
2. Create new project
3. Get connection string from Settings > Database
4. Replace `[YOUR-PASSWORD]` with your password

---

## 🚀 **DEPLOYMENT GUIDE**

### **Option 1: Replit (Easiest)**
1. Import project to Replit
2. Set environment variables in Secrets tab
3. Click Run - automatic deployment
4. Access via provided `.replit.app` URL

### **Option 2: Vercel (Recommended)**
1. Connect GitHub repository to Vercel
2. Set environment variables in dashboard
3. Deploy with single click
4. Custom domain setup available

### **Option 3: Netlify**
1. Connect repository to Netlify
2. Build command: `npm run build`
3. Publish directory: `dist`
4. Set environment variables
5. Deploy automatically

### **Option 4: Traditional Hosting**
1. Build project: `npm run build`
2. Upload `dist/` folder to web server
3. Configure environment variables
4. Set up SSL certificate
5. Point domain to server

---

## 🎨 **WHITE-LABEL CUSTOMIZATION**

### **30-Minute Rebranding Process**

#### **Step 1: Brand Configuration**
Edit `shared/branding.ts`:

```typescript
export const BRAND_CONFIG = {
  // Basic Information
  name: "Your Hotel Name",
  tagline: "Your luxury experience awaits",
  description: "Your hotel description",
  
  // Contact Information
  phone: "+1-555-0123",
  email: "info@yourhotel.com",
  address: "123 Luxury Lane, Paradise City",
  
  // Branding
  currency: "USD", // USD, EUR, GBP, etc.
  currencySymbol: "$",
  
  // Colors (optional - can use defaults)
  colors: {
    primary: "#D4AF37",    // Gold accent
    background: "#000000", // Black background
    text: "#FFFFFF"        // White text
  },
  
  // Social Media (optional)
  social: {
    instagram: "your_instagram",
    facebook: "your_facebook",
    twitter: "your_twitter"
  }
};
```

#### **Step 2: Visual Assets** (Optional)
Replace images in:
- Hero section images (4 luxury hotel photos)
- Room gallery images
- About section image
- Logo/favicon (if needed)

#### **Step 3: Content Customization**
Edit text content in:
- `client/src/components/hero-section.tsx` - Main headlines
- `client/src/components/about-section.tsx` - About text
- `client/src/components/testimonials-section.tsx` - Reviews
- `client/src/components/amenities-section.tsx` - Features list

### **Advanced Customization**

#### **Room Types & Pricing**
Edit `client/src/components/booking-section.tsx`:

```typescript
const roomPrices = {
  standard: 250,    // Standard room price per night
  luxury: 450,      // Luxury suite price per night  
  penthouse: 850    // Penthouse price per night
};
```

#### **Color Scheme**
Edit `client/src/index.css` for custom colors:

```css
:root {
  --luxury-gold: #D4AF37;      /* Your accent color */
  --charcoal: #1a1a1a;         /* Dark background */
  --background: #000000;        /* Main background */
}
```

---

## 🔌 **API DOCUMENTATION**

### **Booking Endpoints**

#### **Create Booking**
```http
POST /api/bookings
Content-Type: application/json

{
  "firstName": "John",
  "lastName": "Doe", 
  "email": "john@example.com",
  "phone": "+1-555-0123",
  "checkIn": "2025-08-01",
  "checkOut": "2025-08-05",
  "roomType": "luxury",
  "guests": 2,
  "specialRequests": "Late checkout please"
}

Response: 201 Created
{
  "id": "booking_id",
  "status": "confirmed",
  "totalAmount": 1800,
  "confirmationNumber": "ALT-2025-001"
}
```

#### **Get Bookings**
```http
GET /api/bookings
GET /api/bookings/:id
GET /api/bookings/email/:email
```

#### **Update Booking**
```http
PATCH /api/bookings/:id
{
  "status": "confirmed" | "cancelled" | "pending"
}
```

### **Payment Endpoints**

#### **Create Payment Intent**
```http
POST /api/create-payment-intent
{
  "amount": 1800,
  "currency": "usd",
  "bookingId": "booking_id"
}

Response: 200 OK
{
  "clientSecret": "pi_3Xyz..._secret_..."
}
```

### **User Management Endpoints**
```http
GET    /api/users          # List all users
POST   /api/users          # Create user
GET    /api/users/:id      # Get user by ID
PATCH  /api/users/:id      # Update user
DELETE /api/users/:id      # Delete user
```

### **Room Management Endpoints**
```http
GET    /api/rooms          # List all rooms
POST   /api/rooms          # Create room
GET    /api/rooms/:id      # Get room by ID
PATCH  /api/rooms/:id      # Update room
DELETE /api/rooms/:id      # Delete room
```

---

## 📊 **DATABASE SCHEMA**

### **Core Tables**

#### **Users Table**
```sql
CREATE TABLE users (
  id VARCHAR PRIMARY KEY,
  email VARCHAR UNIQUE,
  first_name VARCHAR,
  last_name VARCHAR,
  profile_image_url VARCHAR,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

#### **Bookings Table**
```sql
CREATE TABLE bookings (
  id VARCHAR PRIMARY KEY,
  first_name VARCHAR NOT NULL,
  last_name VARCHAR NOT NULL,
  email VARCHAR NOT NULL,
  phone VARCHAR NOT NULL,
  check_in DATE NOT NULL,
  check_out DATE NOT NULL,
  room_type VARCHAR NOT NULL,
  guests INTEGER DEFAULT 1,
  special_requests TEXT,
  status VARCHAR DEFAULT 'pending',
  total_amount INTEGER,
  confirmation_number VARCHAR,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### **Rooms Table**
```sql
CREATE TABLE rooms (
  id VARCHAR PRIMARY KEY,
  name VARCHAR NOT NULL,
  type VARCHAR NOT NULL,
  price_per_night INTEGER NOT NULL,
  capacity INTEGER NOT NULL,
  amenities TEXT[],
  description TEXT,
  image_url VARCHAR,
  is_available BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### **Reviews Table**
```sql
CREATE TABLE reviews (
  id VARCHAR PRIMARY KEY,
  guest_name VARCHAR NOT NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  booking_id VARCHAR,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### **Database Migrations**
Run migrations with:
```bash
npm run db:generate  # Generate migration files
npm run db:migrate   # Apply migrations
npm run db:push      # Push schema changes (development)
```

---

## 🧪 **TESTING GUIDE**

### **Payment Testing**
Use Stripe test cards:
- **Successful payment**: `4242 4242 4242 4242`
- **Declined payment**: `4000 0000 0000 0002`
- **Requires authentication**: `4000 0025 0000 3155`
- **Expired card**: `4000 0000 0000 0069`

Any future date for expiry, any 3-digit CVC.

### **Booking Flow Testing**
1. Fill out booking form on homepage
2. Submit form - should redirect to checkout
3. Enter test card details
4. Complete payment - should redirect to success page
5. Check admin dashboard for new booking
6. Test booking lookup in guest dashboard

### **Admin Dashboard Testing**
1. Access `/admin-login`
2. Use default credentials or set up authentication
3. Test booking management functions
4. Verify analytics and reporting features
5. Test staff management and reviews system

---

## 🛡 **SECURITY CONSIDERATIONS**

### **Production Security Checklist**
- [ ] Use HTTPS in production (SSL certificate)
- [ ] Set secure environment variables
- [ ] Enable CORS restrictions
- [ ] Implement rate limiting on API endpoints
- [ ] Validate all user inputs with Zod schemas
- [ ] Use Stripe's secure payment processing
- [ ] Regular security updates for dependencies

### **Data Protection**
- Payment data handled entirely by Stripe (PCI compliant)
- Personal data encrypted in transit and at rest
- Database credentials secured with environment variables
- Session management with secure cookies
- Input validation prevents SQL injection

---

## 🔧 **MAINTENANCE & UPDATES**

### **Regular Maintenance Tasks**
- **Weekly**: Monitor error logs and performance
- **Monthly**: Update dependencies (`npm update`)
- **Quarterly**: Review and update security measures
- **Annually**: Update Stripe API version if needed

### **Monitoring Recommendations**
- Set up error logging (Sentry recommended)
- Monitor payment success rates
- Track booking conversion rates
- Monitor page load speeds
- Set up uptime monitoring

### **Backup Strategy**
- **Database**: Daily automated backups
- **Code**: Version control with Git
- **Assets**: CDN or cloud storage backup
- **Environment**: Document all configuration

---

## 📞 **SUPPORT & TROUBLESHOOTING**

### **Common Issues**

#### **Payment Issues**
- **Problem**: Payment form not loading
- **Solution**: Check Stripe keys are set correctly
- **Problem**: Payment fails
- **Solution**: Verify test card numbers and Stripe account status

#### **Database Issues**
- **Problem**: Connection errors
- **Solution**: Verify DATABASE_URL and database server status
- **Problem**: Migration errors  
- **Solution**: Check database permissions and schema conflicts

#### **Deployment Issues**
- **Problem**: Build failures
- **Solution**: Check Node.js version compatibility (16+ required)
- **Problem**: Environment variables not working
- **Solution**: Verify variable names and restart application

### **Getting Help**
1. Check this documentation first
2. Review error logs for specific messages
3. Test with minimal configuration
4. Contact support with detailed error descriptions

### **Performance Optimization**
- Enable gzip compression on server
- Optimize images (WebP format recommended)
- Use CDN for static assets
- Implement database connection pooling
- Monitor and optimize database queries

---

**This documentation covers everything needed to successfully deploy, customize, and maintain the Altura platform. Keep this guide handy for reference during setup and ongoing operations.**