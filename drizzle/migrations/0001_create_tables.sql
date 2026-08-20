-- Migration for Altura Hotel Booking System
-- Create tables for users, rooms, bookings, reviews, and amenities

-- Users table
CREATE TABLE IF NOT EXISTS "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"email" text NOT NULL,
	"password" text NOT NULL,
	"first_name" text,
	"last_name" text,
	"phone" text,
	"role" text DEFAULT 'guest',
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);

-- Rooms table
CREATE TABLE IF NOT EXISTS "rooms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"title" text NOT NULL,
	"description" text,
	"price" numeric(10,2) NOT NULL,
	"currency" text DEFAULT 'EUR',
	"bed_type" text,
	"size" text,
	"features" text[],
	"amenities" text[],
	"image_url" text,
	"is_available" boolean DEFAULT true,
	"max_occupancy" integer DEFAULT 2,
	"room_type" text NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

-- Bookings table
CREATE TABLE IF NOT EXISTS "bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" uuid,
	"room_id" uuid,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text NOT NULL,
	"check_in" timestamp NOT NULL,
	"check_out" timestamp NOT NULL,
	"room_type" text NOT NULL,
	"special_requests" text,
	"total_price" numeric(10,2),
	"status" text DEFAULT 'pending',
	"payment_status" text DEFAULT 'unpaid',
	"guest_count" integer DEFAULT 1,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

-- Reviews table
CREATE TABLE IF NOT EXISTS "reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"booking_id" uuid,
	"user_id" uuid,
	"rating" integer NOT NULL,
	"title" text,
	"comment" text,
	"is_verified" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

-- Amenities table
CREATE TABLE IF NOT EXISTS "amenities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"title" text NOT NULL,
	"description" text,
	"icon" text,
	"category" text,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

-- Add foreign key constraints
DO $$ BEGIN
 ALTER TABLE "bookings" ADD CONSTRAINT "bookings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "bookings" ADD CONSTRAINT "bookings_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "reviews" ADD CONSTRAINT "reviews_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "reviews" ADD CONSTRAINT "reviews_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- Insert sample room data
INSERT INTO "rooms" ("title", "description", "price", "bed_type", "size", "features", "amenities", "image_url", "room_type") VALUES
('Standard Room', 'Elegant comfort with premium amenities in our beautifully appointed standard rooms.', 250.00, 'King Bed', '35m²', '{"Rainfall Shower"}', '{"WiFi", "AC", "Minibar"}', 'https://images.unsplash.com/photo-1590490360182-c33d57733427', 'standard'),
('Luxury Suite', 'Generous living space with separate bedroom and stunning city views.', 450.00, 'King Bed', '60m²', '{"Butler Service"}', '{"WiFi", "AC", "Minibar", "Butler"}', 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b', 'suite'),
('Penthouse', 'Ultimate luxury with panoramic views, private terrace, and exclusive amenities.', 850.00, 'King Bed', '120m²', '{"Private Jacuzzi"}', '{"WiFi", "AC", "Minibar", "Butler", "Jacuzzi", "Terrace"}', 'https://images.unsplash.com/photo-1571896349842-33c89424de2d', 'penthouse')
ON CONFLICT DO NOTHING;

-- Insert sample amenity data
INSERT INTO "amenities" ("title", "description", "icon", "category") VALUES
('Rooftop Pool', 'Infinity pool with panoramic views of the city skyline.', 'Waves', 'recreation'),
('Luxury Spa', 'Rejuvenate with our signature treatments and wellness therapies.', 'Heart', 'wellness'),
('Fine Dining', 'Michelin-starred restaurant offering exquisite culinary experiences.', 'Utensils', 'dining'),
('24/7 Concierge', 'Personalized service tailored to exceed your expectations.', 'Bell', 'service'),
('Fitness Center', 'State-of-the-art equipment and personal training sessions.', 'Dumbbell', 'fitness'),
('High-Speed WiFi', 'Complimentary premium internet access throughout the property.', 'Wifi', 'technology'),
('Airport Transfer', 'Luxury transportation service to and from the airport.', 'Car', 'transport'),
('Exclusive Bar', 'Craft cocktails and rare spirits in an intimate atmosphere.', 'Wine', 'dining')
ON CONFLICT DO NOTHING;