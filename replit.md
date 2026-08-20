# Hotel Booking Application - Altura

## Overview

This is a luxury hotel booking application for "Altura," built as a full-stack web application with a React frontend, Express.js backend, and PostgreSQL persistence. The application features a sophisticated hotel landing page with room displays, amenities showcase, and a complete booking system with a premium black theme.

## AI Operations Copilot

Altura includes an approval-gated guest-operations workflow designed as an applied AI case study:

1. Eligible concierge messages enter a persisted operations queue with request deduplication and booking context when the guest email matches a reservation.
2. A strict structured model path is optional and rate-limited; deterministic triage remains the no-cost fallback.
3. Staff review the intent, priority, extracted details, recommendation, confidence, and audit history before approving or rejecting.
4. A signed server-side staff session protects all operations data and actions. The audit actor comes from the verified session, while an atomic compare-and-set claim prevents concurrent approvals from duplicating actions.
5. Approval executes only an allowlisted internal action, then creates a separately audited handoff delivery. The booking store acts as the PMS surface, service requests act as the ticketing surface, concierge lead capture is the CRM surface, and Slack is the live staff-channel integration; the local delivery adapter remains a reliable fallback.
6. The command center makes the full workflow visible—intake, booking context, structured triage, controlled action, external routing, and evidence—and includes a transparent scenario-value panel. It distinguishes modeled minutes/value from realized commercial outcomes and shows SLA/escalation impact as unmeasured until real hotel baseline data is connected.
7. The admin dashboard can run and save a fixed hospitality evaluation set reporting intent/action accuracy, safe-action rate, latency, model fallback rate, and confidence calibration.

Run `npm run test:ai-operations` with `BASE_URL` and `STAFF_PASSWORD` set to validate staff authentication, blocked anonymous access, booking context, chat intake, idempotency, atomic approval, handoff, evaluation, rejection protection, cancellation, and value metrics in one end-to-end smoke test.

## User Preferences

- Preferred communication style: Simple, everyday language
- Design preference: Premium black background with luxury gold accents
- Backend preference: PostgreSQL via Drizzle with the node-postgres driver

## Recent Changes (October 2025)

✓ Converted to premium black theme with luxury gold accents
✓ Built complete backend system with memory storage (database-ready)
✓ Implemented comprehensive database schema with 5 main tables
✓ Created RESTful API endpoints for all entities (15+ endpoints)
✓ Built enterprise-grade admin dashboard with analytics
✓ Added client dashboard for guest booking management
✓ Implemented smart database switching (memory → Supabase)
✓ Enhanced error handling and validation across backend
✓ Created professional booking management system
✓ Fixed all validation schema errors and field mismatches
✓ Added complete DELETE endpoints for full CRUD operations
✓ Tested all frontend functionality and user authentication flows
✓ Validated enterprise features: live chat, loyalty program, revenue analytics
✓ Confirmed booking form creates real database entries
✓ System ready for Flippa sale with instant demo capability
✓ Fixed all frontend CRUD functionality issues
✓ Replaced problematic Select components with native HTML selects
✓ Added comprehensive console logging for debugging
✓ Enhanced button loading states and error handling
✓ Created detailed testing instructions for manual verification
✓ Confirmed complete booking flow: Main site → Admin dashboard working perfectly
✓ Guest dashboard already has full booking lookup and management features
✓ All CRUD operations verified working through console logs and API testing
✓ Added export functionality to Revenue Analytics page with CSV and Report generation
✓ Implemented fully functional loyalty program with real point deduction system
✓ Built complete Quick Actions: Book with Points, Transfer Points, Gift Points
✓ Enhanced loyalty program with dark theme and professional toast notifications
✓ Built complete staff management system with full CRUD operations
✓ Created customer reviews system with mock data and filtering
✓ Added consistent navigation headers across all dashboard pages
✓ Enhanced navigation with "Back to Dashboard" buttons on all admin pages
✓ Created elegant sliding photo hero section with luxury amenities showcase
✓ Enhanced title text with sophisticated typography and luxury gold gradients
✓ Added auto-playing carousel with 4 luxury hotel images and smooth transitions
✓ Refined transitions to be smoother and more elegant (3.5s fades)
✓ Made title text smaller, more elegant with prominent gold styling
✓ Improved photo-title matching for better cohesion
✓ Fixed mobile AI chat styling with responsive design and proper input handling
✓ Connected AI chat to real OpenAI API with intelligent hotel-specific responses
✓ Resolved mobile text input disappearing issue with proper flex layout
✓ Enhanced chat UI with shadow effects, smooth transitions, and mobile-optimized sizing
✓ System fully tested and production-ready with memory storage backend
✓ Created comprehensive white-label branding system with centralized configuration
✓ Added complete customization guide for buyers with expected customization times
✓ Made all brand references configurable through shared/branding.ts
✓ Enhanced AI chat with configurable brand-specific prompts and messaging
✓ System ready for instant rebranding - buyers can customize in 30 minutes
✓ Added White-Label customization tab to Admin dashboard with buyer guidance
✓ Optimized both Admin and Guest dashboards for mobile devices
✓ Fixed mobile spacing, responsive typography, and button layouts
✓ Enhanced mobile experience with proper touch targets and readable text
✓ **FLIPPA SALE PACKAGE COMPLETE**: Created complete documentation suite
✓ **Stripe Payment Integration**: Live payment processing with secure checkout flow
✓ **Advanced SEO System**: Meta tags, Open Graph, Twitter Cards, Schema.org structured data
✓ **Complete Sale Documentation**: Business strategy, technical docs, demo guide
✓ **Payment Flow Optimization**: Fast-loading checkout with booking summaries
✓ **Market-Ready Platform**: $5,000-$7,500 Flippa valuation with instant demo capability
✓ **AI CHATBOT ENHANCEMENTS**: Complete business-trained AI with comprehensive hotel knowledge
✓ **Lead Capture System**: Intelligent lead collection with name, email, phone tracking
✓ **Enhanced AI Training**: Expanded system prompt with full hotel details (200+ rooms, dining, spa, etc.)
✓ **Smart Lead Detection**: Automatic extraction of contact info from conversations
✓ **Simplified Chat Interface**: Clean, text-based chat without voice features for reliability

## System Architecture

The application follows a modern full-stack architecture with clear separation between frontend and backend concerns:

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for client-side routing
- **Styling**: Tailwind CSS with custom design system
- **UI Components**: Shadcn/ui component library with Radix UI primitives
- **State Management**: TanStack Query (React Query) for server state
- **Form Handling**: React Hook Form with Zod validation
- **Build Tool**: Vite for development and production builds

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Database**: Smart dual-storage (Memory + PostgreSQL with Drizzle ORM)
- **Database Provider**: Memory storage (dev) → Supabase/PostgreSQL (production)
- **API Style**: RESTful APIs with JSON responses (15+ endpoints)
- **Data Layer**: Complete CRUD operations for all entities
- **Admin System**: Enterprise-grade management dashboard

## Key Components

### Data Layer
- **ORM**: Drizzle ORM for type-safe database operations
- **Schema**: Shared schema definitions between frontend and backend
- **Validation**: Zod schemas for runtime type checking
- **Storage Interface**: Abstracted storage layer with memory implementation for development

### Frontend Components
- **Landing Page**: Multi-section hotel showcase (hero, rooms, amenities, about, testimonials)
- **Booking Form**: Complete reservation system with form validation
- **Admin Dashboard**: Enterprise management system with analytics and room management
- **Client Dashboard**: Guest booking management and reservation lookup
- **UI Components**: Comprehensive component library (buttons, cards, forms, dialogs, etc.)
- **Navigation**: Multi-page routing with smooth scrolling and dashboard access

### Backend Services
- **API Routes**: RESTful endpoints for booking management
- **Error Handling**: Centralized error handling with proper HTTP status codes
- **Logging**: Request/response logging for API endpoints
- **Development Tools**: Hot reloading with Vite integration

## Data Flow

1. **User Interaction**: Users browse the hotel landing page and fill out booking forms
2. **Form Validation**: Client-side validation using React Hook Form and Zod schemas
3. **API Communication**: TanStack Query manages API calls with automatic retries and caching
4. **Server Processing**: Express routes handle booking creation with validation
5. **Database Operations**: Drizzle ORM executes type-safe database queries
6. **Response Handling**: Success/error feedback through toast notifications

### Database Schema
- **Users Table**: Guest profiles and authentication data
- **Rooms Table**: Room inventory with pricing, amenities, and availability
- **Bookings Table**: Complete reservation data (guest info, dates, room type, special requests, status)
- **Reviews Table**: Guest feedback and rating system
- **Amenities Table**: Hotel features and services catalog
- **Sessions Table**: Secure session management (for future authentication)

## External Dependencies

### Database
- **Neon Database**: Serverless PostgreSQL hosting
- **Connection**: Environment-based database URL configuration

### UI/UX Libraries
- **Radix UI**: Accessible primitive components
- **Lucide React**: Icon library
- **Tailwind CSS**: Utility-first styling
- **Date-fns**: Date manipulation utilities

### Development Tools
- **Replit Integration**: Development environment optimizations
- **ESBuild**: Production bundling for server code
- **TypeScript**: Type checking across the entire stack

## Deployment Strategy

### Development
- **Frontend**: Vite dev server with HMR
- **Backend**: tsx for TypeScript execution with hot reloading
- **Database**: Drizzle migrations for schema management

### Production
- **Frontend**: Static build served by Express
- **Backend**: Bundled Node.js application
- **Database**: Production PostgreSQL with connection pooling
- **Environment**: Environment variables for configuration

### Build Process
1. Frontend assets built with Vite to `dist/public`
2. Server code bundled with ESBuild to `dist/index.js`
3. Single production server serves both static assets and API routes

The application is designed for easy deployment on platforms like Replit, with all necessary configuration files and environment setup included.