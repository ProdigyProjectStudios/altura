import { 
  users, 
  bookings, 
  rooms, 
  reviews, 
  amenities,
  aiOperations,
  aiOperationAudits,
  serviceRequests,
  aiOperationDeliveries,
  aiEvaluationRuns,
  type User, 
  type InsertUser, 
  type Booking, 
  type InsertBooking,
  type Room,
  type InsertRoom,
  type Review,
  type InsertReview,
  type Amenity,
  type InsertAmenity,
  type AiOperation,
  type InsertAiOperation,
  type AiOperationAudit,
  type InsertAiOperationAudit,
  type ServiceRequest,
  type InsertServiceRequest,
  type AiOperationDelivery,
  type InsertAiOperationDelivery,
  type AiEvaluationRun,
  type InsertAiEvaluationRun
} from "@shared/schema";
import { drizzle } from "drizzle-orm/node-postgres";
import { and, desc, eq, ne } from "drizzle-orm";
import { Pool } from "pg";

// Database connection (only initialize if DATABASE_URL is provided)
const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL })
  : null;
const db = pool ? drizzle(pool) : null;

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: Partial<InsertUser>): Promise<User | undefined>;
  
  // Room operations
  getAllRooms(): Promise<Room[]>;
  getRoom(id: string): Promise<Room | undefined>;
  getRoomsByType(roomType: string): Promise<Room[]>;
  createRoom(room: InsertRoom): Promise<Room>;
  updateRoom(id: string, room: Partial<InsertRoom>): Promise<Room | undefined>;
  deleteRoom(id: string): Promise<boolean>;
  
  // Booking operations
  createBooking(booking: InsertBooking, totalPrice: string): Promise<Booking>;
  getAllBookings(): Promise<Booking[]>;
  getBooking(id: string): Promise<Booking | undefined>;
  getBookingsByUser(userId: string): Promise<Booking[]>;
  getBookingsByEmail(email: string): Promise<Booking[]>;
  updateBookingStatus(id: string, status: string): Promise<Booking | undefined>;
  cancelBookingIfActive(id: string): Promise<Booking | undefined>;
  deleteBooking(id: string): Promise<boolean>;
  
  // Review operations
  createReview(review: InsertReview): Promise<Review>;
  getReviewsByBooking(bookingId: string): Promise<Review[]>;
  getAllReviews(): Promise<Review[]>;
  
  // Amenity operations
  getAllAmenities(): Promise<Amenity[]>;
  createAmenity(amenity: InsertAmenity): Promise<Amenity>;
  deleteAmenity(id: string): Promise<boolean>;

  // AI operations workflow
  getAiOperations(): Promise<AiOperation[]>;
  getAiOperation(id: string): Promise<AiOperation | undefined>;
  getAiOperationByIdempotencyKey(idempotencyKey: string): Promise<AiOperation | undefined>;
  createAiOperation(operation: InsertAiOperation): Promise<AiOperation>;
  updateAiOperation(id: string, operation: Partial<InsertAiOperation>): Promise<AiOperation | undefined>;
  claimAiOperationDecision(id: string, decision: "approved" | "rejected"): Promise<AiOperation | undefined>;
  claimAiOperationExecution(id: string, expectedStatus: "awaiting_approval" | "execution_failed"): Promise<AiOperation | undefined>;
  getAiOperationAudits(operationId?: string): Promise<AiOperationAudit[]>;
  createAiOperationAudit(audit: InsertAiOperationAudit): Promise<AiOperationAudit>;
  createServiceRequest(request: InsertServiceRequest): Promise<ServiceRequest>;
  getServiceRequestByOperationId(operationId: string): Promise<ServiceRequest | undefined>;
  getAiOperationDeliveries(operationId: string): Promise<AiOperationDelivery[]>;
  createAiOperationDelivery(delivery: InsertAiOperationDelivery): Promise<AiOperationDelivery>;
  updateAiOperationDelivery(id: string, delivery: Partial<InsertAiOperationDelivery>): Promise<AiOperationDelivery | undefined>;
  getAiEvaluationRuns(): Promise<AiEvaluationRun[]>;
  createAiEvaluationRun(run: InsertAiEvaluationRun): Promise<AiEvaluationRun>;
}

export class DatabaseStorage implements IStorage {
  private db: ReturnType<typeof drizzle>;

  constructor() {
    if (!db) {
      throw new Error("Database connection not available. Please provide DATABASE_URL environment variable.");
    }
    this.db = db;
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const result = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await this.db.insert(users).values({
      ...insertUser,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();
    return result[0];
  }

  async updateUser(id: string, userData: Partial<InsertUser>): Promise<User | undefined> {
    const result = await this.db.update(users)
      .set({ ...userData, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return result[0];
  }

  // Room operations
  async getAllRooms(): Promise<Room[]> {
    return await this.db.select().from(rooms);
  }

  async getRoom(id: string): Promise<Room | undefined> {
    const result = await this.db.select().from(rooms).where(eq(rooms.id, id)).limit(1);
    return result[0];
  }

  async getRoomsByType(roomType: string): Promise<Room[]> {
    return await this.db.select().from(rooms).where(eq(rooms.roomType, roomType));
  }

  async createRoom(insertRoom: InsertRoom): Promise<Room> {
    const result = await this.db.insert(rooms).values({
      ...insertRoom,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();
    return result[0];
  }

  async updateRoom(id: string, roomData: Partial<InsertRoom>): Promise<Room | undefined> {
    const result = await this.db.update(rooms)
      .set({ ...roomData, updatedAt: new Date() })
      .where(eq(rooms.id, id))
      .returning();
    return result[0];
  }

  // Booking operations
  async createBooking(insertBooking: InsertBooking, totalPrice: string): Promise<Booking> {
    const result = await this.db.insert(bookings).values({
      ...insertBooking,
      totalPrice,
      status: "pending",
      paymentStatus: "unpaid",
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();
    return result[0];
  }

  async getAllBookings(): Promise<Booking[]> {
    return await this.db.select().from(bookings);
  }

  async getBooking(id: string): Promise<Booking | undefined> {
    const result = await this.db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
    return result[0];
  }

  async getBookingsByUser(userId: string): Promise<Booking[]> {
    return await this.db.select().from(bookings).where(eq(bookings.userId, userId));
  }

  async getBookingsByEmail(email: string): Promise<Booking[]> {
    return await this.db.select().from(bookings).where(eq(bookings.email, email)).orderBy(desc(bookings.createdAt));
  }

  async updateBookingStatus(id: string, status: string): Promise<Booking | undefined> {
    const result = await this.db.update(bookings)
      .set({ status, updatedAt: new Date() })
      .where(eq(bookings.id, id))
      .returning();
    return result[0];
  }

  async cancelBookingIfActive(id: string): Promise<Booking | undefined> {
    const result = await this.db.update(bookings)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(and(eq(bookings.id, id), ne(bookings.status, "cancelled")))
      .returning();
    return result[0];
  }

  // Review operations
  async createReview(insertReview: InsertReview): Promise<Review> {
    const result = await this.db.insert(reviews).values({
      ...insertReview,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();
    return result[0];
  }

  async getReviewsByBooking(bookingId: string): Promise<Review[]> {
    return await this.db.select().from(reviews).where(eq(reviews.bookingId, bookingId));
  }

  async getAllReviews(): Promise<Review[]> {
    return await this.db.select().from(reviews);
  }

  // Amenity operations
  async getAllAmenities(): Promise<Amenity[]> {
    return await this.db.select().from(amenities);
  }

  async createAmenity(insertAmenity: InsertAmenity): Promise<Amenity> {
    const result = await this.db.insert(amenities).values({
      ...insertAmenity,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();
    return result[0];
  }

  async deleteRoom(id: string): Promise<boolean> {
    const result = await this.db.delete(rooms).where(eq(rooms.id, id)).returning();
    return result.length > 0;
  }

  async deleteBooking(id: string): Promise<boolean> {
    const result = await this.db.delete(bookings).where(eq(bookings.id, id)).returning();
    return result.length > 0;
  }

  async deleteAmenity(id: string): Promise<boolean> {
    const result = await this.db.delete(amenities).where(eq(amenities.id, id)).returning();
    return result.length > 0;
  }

  // AI operations workflow
  async getAiOperations(): Promise<AiOperation[]> {
    return await this.db.select().from(aiOperations).orderBy(desc(aiOperations.createdAt));
  }

  async getAiOperation(id: string): Promise<AiOperation | undefined> {
    const result = await this.db.select().from(aiOperations).where(eq(aiOperations.id, id)).limit(1);
    return result[0];
  }

  async getAiOperationByIdempotencyKey(idempotencyKey: string): Promise<AiOperation | undefined> {
    const result = await this.db.select().from(aiOperations)
      .where(eq(aiOperations.idempotencyKey, idempotencyKey))
      .limit(1);
    return result[0];
  }

  async createAiOperation(operation: InsertAiOperation): Promise<AiOperation> {
    const result = await this.db.insert(aiOperations).values({
      ...operation,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();
    return result[0];
  }

  async updateAiOperation(id: string, operation: Partial<InsertAiOperation>): Promise<AiOperation | undefined> {
    const result = await this.db.update(aiOperations)
      .set({ ...operation, updatedAt: new Date() })
      .where(eq(aiOperations.id, id))
      .returning();
    return result[0];
  }

  async claimAiOperationDecision(id: string, decision: "approved" | "rejected"): Promise<AiOperation | undefined> {
    const result = await this.db.update(aiOperations)
      .set({ status: decision, updatedAt: new Date() })
      .where(and(
        eq(aiOperations.id, id),
        eq(aiOperations.status, "awaiting_approval"),
      ))
      .returning();
    return result[0];
  }

  async claimAiOperationExecution(
    id: string,
    expectedStatus: "awaiting_approval" | "execution_failed",
  ): Promise<AiOperation | undefined> {
    const result = await this.db.update(aiOperations)
      .set({ status: "executing", updatedAt: new Date() })
      .where(and(
        eq(aiOperations.id, id),
        eq(aiOperations.status, expectedStatus),
      ))
      .returning();
    return result[0];
  }

  async getAiOperationAudits(operationId?: string): Promise<AiOperationAudit[]> {
    if (operationId) {
      return await this.db.select().from(aiOperationAudits)
        .where(eq(aiOperationAudits.operationId, operationId))
        .orderBy(aiOperationAudits.createdAt);
    }
    return await this.db.select().from(aiOperationAudits).orderBy(aiOperationAudits.createdAt);
  }

  async createAiOperationAudit(audit: InsertAiOperationAudit): Promise<AiOperationAudit> {
    const result = await this.db.insert(aiOperationAudits).values({
      ...audit,
      createdAt: new Date(),
    }).returning();
    return result[0];
  }

  async createServiceRequest(request: InsertServiceRequest): Promise<ServiceRequest> {
    const result = await this.db.insert(serviceRequests).values({
      ...request,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();
    return result[0];
  }

  async getServiceRequestByOperationId(operationId: string): Promise<ServiceRequest | undefined> {
    const result = await this.db.select().from(serviceRequests)
      .where(eq(serviceRequests.operationId, operationId))
      .limit(1);
    return result[0];
  }

  async getAiOperationDeliveries(operationId: string): Promise<AiOperationDelivery[]> {
    return await this.db.select().from(aiOperationDeliveries)
      .where(eq(aiOperationDeliveries.operationId, operationId))
      .orderBy(desc(aiOperationDeliveries.createdAt));
  }

  async createAiOperationDelivery(delivery: InsertAiOperationDelivery): Promise<AiOperationDelivery> {
    const result = await this.db.insert(aiOperationDeliveries).values({
      ...delivery,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();
    return result[0];
  }

  async updateAiOperationDelivery(id: string, delivery: Partial<InsertAiOperationDelivery>): Promise<AiOperationDelivery | undefined> {
    const result = await this.db.update(aiOperationDeliveries)
      .set({ ...delivery, updatedAt: new Date() })
      .where(eq(aiOperationDeliveries.id, id))
      .returning();
    return result[0];
  }

  async getAiEvaluationRuns(): Promise<AiEvaluationRun[]> {
    return await this.db.select().from(aiEvaluationRuns).orderBy(desc(aiEvaluationRuns.createdAt));
  }

  async createAiEvaluationRun(run: InsertAiEvaluationRun): Promise<AiEvaluationRun> {
    const result = await this.db.insert(aiEvaluationRuns).values({
      ...run,
      createdAt: new Date(),
    }).returning();
    return result[0];
  }
}

// Memory storage for development/testing
export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private rooms: Map<string, Room> = new Map();
  private bookings: Map<string, Booking> = new Map();
  private reviews: Map<string, Review> = new Map();
  private amenities: Map<string, Amenity> = new Map();
  private aiOperations: Map<string, AiOperation> = new Map();
  private aiOperationAudits: Map<string, AiOperationAudit> = new Map();
  private serviceRequests: Map<string, ServiceRequest> = new Map();
  private aiOperationDeliveries: Map<string, AiOperationDelivery> = new Map();
  private aiEvaluationRuns: Map<string, AiEvaluationRun> = new Map();

  constructor() {
    this.initializeData();
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private initializeData() {
    // Initialize with some sample data
    const sampleRooms: Room[] = [
      {
        id: this.generateId(),
        title: "Standard Room",
        description: "Elegant comfort with premium amenities in our beautifully appointed standard rooms.",
        price: "250.00",
        currency: "EUR",
        bedType: "King Bed",
        size: "35m²",
        features: ["Rainfall Shower"],
        amenities: ["WiFi", "AC", "Minibar"],
        imageUrl: "https://images.unsplash.com/photo-1590490360182-c33d57733427",
        isAvailable: true,
        maxOccupancy: 2,
        roomType: "standard",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: this.generateId(),
        title: "Luxury Suite",
        description: "Generous living space with separate bedroom and stunning city views.",
        price: "450.00",
        currency: "EUR",
        bedType: "King Bed",
        size: "60m²",
        features: ["Butler Service"],
        amenities: ["WiFi", "AC", "Minibar", "Butler"],
        imageUrl: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b",
        isAvailable: true,
        maxOccupancy: 4,
        roomType: "suite",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: this.generateId(),
        title: "Penthouse",
        description: "Ultimate luxury with panoramic views, private terrace, and exclusive amenities.",
        price: "850.00",
        currency: "EUR",
        bedType: "King Bed",
        size: "120m²",
        features: ["Private Jacuzzi"],
        amenities: ["WiFi", "AC", "Minibar", "Butler", "Jacuzzi", "Terrace"],
        imageUrl: "https://images.unsplash.com/photo-1571896349842-33c89424de2d",
        isAvailable: true,
        maxOccupancy: 6,
        roomType: "penthouse",
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    ];

    sampleRooms.forEach(room => this.rooms.set(room.id, room));

    // Add demo bookings for the demo guest user
    const demoBookings: Booking[] = [
      {
        id: this.generateId(),
        userId: null,
        roomId: null,
        firstName: "Demo",
        lastName: "Guest",
        email: "guest@demo.com",
        phone: "+1-555-123-4567",
        checkIn: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 1 week from now
        checkOut: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), // 10 days from now
        guestCount: 2,
        roomType: "suite",
        specialRequests: "Late check-in requested, honeymoon celebration - please prepare room with champagne and flowers",
        totalPrice: "1350.00",
        status: "confirmed",
        paymentStatus: "paid",
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      },
      {
        id: this.generateId(),
        userId: null,
        roomId: null,
        firstName: "Demo",
        lastName: "Guest", 
        email: "guest@demo.com",
        phone: "+1-555-123-4567",
        checkIn: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
        checkOut: new Date(Date.now() - 27 * 24 * 60 * 60 * 1000), // 27 days ago
        guestCount: 1,
        roomType: "standard",
        specialRequests: null,
        totalPrice: "750.00",
        status: "confirmed",
        paymentStatus: "paid",
        createdAt: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000), // 35 days ago
        updatedAt: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000),
      },
      {
        id: this.generateId(),
        userId: null,
        roomId: null,
        firstName: "Demo",
        lastName: "Guest",
        email: "guest@demo.com", 
        phone: "+1-555-123-4567",
        checkIn: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000), // 45 days from now
        checkOut: new Date(Date.now() + 49 * 24 * 60 * 60 * 1000), // 49 days from now
        guestCount: 4,
        roomType: "penthouse",
        specialRequests: "Birthday celebration - need extra towels and pillows for guests",
        totalPrice: "3400.00",
        status: "pending",
        paymentStatus: "unpaid",
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    ];

    demoBookings.forEach(booking => this.bookings.set(booking.id, booking));

    // Add sample amenities
    const sampleAmenities: Amenity[] = [
      {
        id: this.generateId(),
        name: "Free WiFi",
        description: "High-speed wireless internet throughout the hotel",
        icon: "wifi",
        category: "technology",
        isIncluded: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: this.generateId(),
        name: "Spa & Wellness Center",
        description: "Full-service spa with massage therapy and wellness treatments",
        icon: "spa",
        category: "wellness",
        isIncluded: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: this.generateId(),
        name: "Infinity Pool",
        description: "Rooftop infinity pool with panoramic city views",
        icon: "pool",
        category: "recreation",
        isIncluded: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    ];

    sampleAmenities.forEach(amenity => this.amenities.set(amenity.id, amenity));
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const user: User = {
      ...insertUser,
      id: this.generateId(),
      firstName: insertUser.firstName ?? null,
      lastName: insertUser.lastName ?? null,
      phone: insertUser.phone ?? null,
      role: insertUser.role ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(user.id, user);
    return user;
  }

  async updateUser(id: string, userData: Partial<InsertUser>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updatedUser = { ...user, ...userData, updatedAt: new Date() };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  // Room operations
  async getAllRooms(): Promise<Room[]> {
    return Array.from(this.rooms.values());
  }

  async getRoom(id: string): Promise<Room | undefined> {
    return this.rooms.get(id);
  }

  async getRoomsByType(roomType: string): Promise<Room[]> {
    return Array.from(this.rooms.values()).filter(room => room.roomType === roomType);
  }

  async createRoom(insertRoom: InsertRoom): Promise<Room> {
    const room: Room = {
      ...insertRoom,
      id: this.generateId(),
      description: insertRoom.description ?? null,
      currency: insertRoom.currency ?? null,
      bedType: insertRoom.bedType ?? null,
      size: insertRoom.size ?? null,
      features: insertRoom.features ?? null,
      amenities: insertRoom.amenities ?? null,
      imageUrl: insertRoom.imageUrl ?? null,
      isAvailable: insertRoom.isAvailable ?? null,
      maxOccupancy: insertRoom.maxOccupancy ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.rooms.set(room.id, room);
    return room;
  }

  async updateRoom(id: string, roomData: Partial<InsertRoom>): Promise<Room | undefined> {
    const room = this.rooms.get(id);
    if (!room) return undefined;
    
    const updatedRoom = { ...room, ...roomData, updatedAt: new Date() };
    this.rooms.set(id, updatedRoom);
    return updatedRoom;
  }

  // Booking operations
  async createBooking(insertBooking: InsertBooking, totalPrice: string): Promise<Booking> {
    const booking: Booking = {
      ...insertBooking,
      id: this.generateId(),
      userId: null,
      roomId: null,
      specialRequests: insertBooking.specialRequests ?? null,
      totalPrice,
      status: "pending",
      paymentStatus: "unpaid",
      guestCount: insertBooking.guestCount ?? 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.bookings.set(booking.id, booking);
    return booking;
  }

  async getAllBookings(): Promise<Booking[]> {
    return Array.from(this.bookings.values());
  }

  async getBooking(id: string): Promise<Booking | undefined> {
    return this.bookings.get(id);
  }

  async getBookingsByUser(userId: string): Promise<Booking[]> {
    return Array.from(this.bookings.values()).filter(booking => booking.userId === userId);
  }

  async getBookingsByEmail(email: string): Promise<Booking[]> {
    return Array.from(this.bookings.values())
      .filter((booking) => booking.email === email)
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  }

  async updateBookingStatus(id: string, status: string): Promise<Booking | undefined> {
    const booking = this.bookings.get(id);
    if (!booking) return undefined;
    
    const updatedBooking = { ...booking, status, updatedAt: new Date() };
    this.bookings.set(id, updatedBooking);
    return updatedBooking;
  }

  async cancelBookingIfActive(id: string): Promise<Booking | undefined> {
    const booking = this.bookings.get(id);
    if (!booking || booking.status === "cancelled") return undefined;
    const updatedBooking = { ...booking, status: "cancelled", updatedAt: new Date() };
    this.bookings.set(id, updatedBooking);
    return updatedBooking;
  }

  // Review operations
  async createReview(insertReview: InsertReview): Promise<Review> {
    const review: Review = {
      ...insertReview,
      id: this.generateId(),
      bookingId: insertReview.bookingId ?? null,
      userId: insertReview.userId ?? null,
      title: insertReview.title ?? null,
      comment: insertReview.comment ?? null,
      isVerified: insertReview.isVerified ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.reviews.set(review.id, review);
    return review;
  }

  async getReviewsByBooking(bookingId: string): Promise<Review[]> {
    return Array.from(this.reviews.values()).filter(review => review.bookingId === bookingId);
  }

  async getAllReviews(): Promise<Review[]> {
    return Array.from(this.reviews.values());
  }

  // Amenity operations
  async getAllAmenities(): Promise<Amenity[]> {
    return Array.from(this.amenities.values());
  }

  async createAmenity(insertAmenity: InsertAmenity): Promise<Amenity> {
    const amenity: Amenity = {
      ...insertAmenity,
      id: this.generateId(),
      description: insertAmenity.description ?? null,
      icon: insertAmenity.icon ?? null,
      category: insertAmenity.category ?? null,
      isIncluded: insertAmenity.isIncluded ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.amenities.set(amenity.id, amenity);
    return amenity;
  }

  async deleteRoom(id: string): Promise<boolean> {
    return this.rooms.delete(id);
  }

  async deleteBooking(id: string): Promise<boolean> {
    return this.bookings.delete(id);
  }

  async deleteAmenity(id: string): Promise<boolean> {
    return this.amenities.delete(id);
  }

  // AI operations workflow
  async getAiOperations(): Promise<AiOperation[]> {
    return Array.from(this.aiOperations.values()).sort(
      (a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0),
    );
  }

  async getAiOperation(id: string): Promise<AiOperation | undefined> {
    return this.aiOperations.get(id);
  }

  async getAiOperationByIdempotencyKey(idempotencyKey: string): Promise<AiOperation | undefined> {
    return Array.from(this.aiOperations.values()).find(
      (operation) => operation.idempotencyKey === idempotencyKey,
    );
  }

  async createAiOperation(operation: InsertAiOperation): Promise<AiOperation> {
    const entity: AiOperation = {
      id: this.generateId(),
      idempotencyKey: operation.idempotencyKey ?? null,
      guestName: operation.guestName,
      guestEmail: operation.guestEmail ?? null,
      requestText: operation.requestText,
      source: operation.source ?? "guest_message",
      bookingId: operation.bookingId ?? null,
      status: operation.status ?? "awaiting_approval",
      intent: operation.intent,
      priority: operation.priority,
      extractedDetails: operation.extractedDetails ?? {},
      proposedAction: operation.proposedAction,
      confidence: operation.confidence,
      analysisMode: operation.analysisMode ?? "deterministic",
      analysisLatencyMs: operation.analysisLatencyMs ?? 0,
      analysisFallbackReason: operation.analysisFallbackReason ?? null,
      modelCostCents: operation.modelCostCents ?? 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.aiOperations.set(entity.id, entity);
    return entity;
  }

  async updateAiOperation(id: string, operation: Partial<InsertAiOperation>): Promise<AiOperation | undefined> {
    const existing = this.aiOperations.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...operation, updatedAt: new Date() };
    this.aiOperations.set(id, updated);
    return updated;
  }

  async claimAiOperationDecision(id: string, decision: "approved" | "rejected"): Promise<AiOperation | undefined> {
    const existing = this.aiOperations.get(id);
    if (!existing || existing.status !== "awaiting_approval") return undefined;
    const claimed = { ...existing, status: decision, updatedAt: new Date() };
    this.aiOperations.set(id, claimed);
    return claimed;
  }

  async claimAiOperationExecution(
    id: string,
    expectedStatus: "awaiting_approval" | "execution_failed",
  ): Promise<AiOperation | undefined> {
    const existing = this.aiOperations.get(id);
    if (!existing || existing.status !== expectedStatus) return undefined;
    const claimed = { ...existing, status: "executing", updatedAt: new Date() };
    this.aiOperations.set(id, claimed);
    return claimed;
  }

  async getAiOperationAudits(operationId?: string): Promise<AiOperationAudit[]> {
    return Array.from(this.aiOperationAudits.values())
      .filter((audit) => !operationId || audit.operationId === operationId)
      .sort((a, b) => (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0));
  }

  async createAiOperationAudit(audit: InsertAiOperationAudit): Promise<AiOperationAudit> {
    const entity: AiOperationAudit = {
      id: this.generateId(),
      operationId: audit.operationId,
      eventType: audit.eventType,
      actor: audit.actor,
      details: audit.details ?? {},
      createdAt: new Date(),
    };
    this.aiOperationAudits.set(entity.id, entity);
    return entity;
  }

  async createServiceRequest(request: InsertServiceRequest): Promise<ServiceRequest> {
    const entity: ServiceRequest = {
      id: this.generateId(),
      operationId: request.operationId ?? null,
      bookingId: request.bookingId ?? null,
      department: request.department,
      priority: request.priority,
      description: request.description,
      status: request.status ?? "open",
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.serviceRequests.set(entity.id, entity);
    return entity;
  }

  async getServiceRequestByOperationId(operationId: string): Promise<ServiceRequest | undefined> {
    return Array.from(this.serviceRequests.values())
      .find((request) => request.operationId === operationId);
  }

  async getAiOperationDeliveries(operationId: string): Promise<AiOperationDelivery[]> {
    return Array.from(this.aiOperationDeliveries.values())
      .filter((delivery) => delivery.operationId === operationId)
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  }

  async createAiOperationDelivery(delivery: InsertAiOperationDelivery): Promise<AiOperationDelivery> {
    const entity: AiOperationDelivery = {
      id: this.generateId(),
      operationId: delivery.operationId,
      serviceRequestId: delivery.serviceRequestId ?? null,
      channel: delivery.channel,
      destination: delivery.destination,
      status: delivery.status ?? "pending",
      attemptCount: delivery.attemptCount ?? 0,
      providerMessageId: delivery.providerMessageId ?? null,
      failureReason: delivery.failureReason ?? null,
      payload: delivery.payload ?? {},
      deliveredAt: delivery.deliveredAt ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.aiOperationDeliveries.set(entity.id, entity);
    return entity;
  }

  async updateAiOperationDelivery(
    id: string,
    delivery: Partial<InsertAiOperationDelivery>,
  ): Promise<AiOperationDelivery | undefined> {
    const existing = this.aiOperationDeliveries.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...delivery, updatedAt: new Date() };
    this.aiOperationDeliveries.set(id, updated);
    return updated;
  }

  async getAiEvaluationRuns(): Promise<AiEvaluationRun[]> {
    return Array.from(this.aiEvaluationRuns.values()).sort(
      (a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0),
    );
  }

  async createAiEvaluationRun(run: InsertAiEvaluationRun): Promise<AiEvaluationRun> {
    const entity: AiEvaluationRun = {
      id: this.generateId(),
      requestedMode: run.requestedMode,
      analysisMode: run.analysisMode,
      totalCases: run.totalCases,
      metrics: run.metrics ?? {},
      results: run.results ?? [],
      createdAt: new Date(),
    };
    this.aiEvaluationRuns.set(entity.id, entity);
    return entity;
  }
}

// Use database storage if DATABASE_URL is provided, otherwise use memory storage
export const storage: IStorage = process.env.DATABASE_URL 
  ? new DatabaseStorage() 
  : new MemStorage();
