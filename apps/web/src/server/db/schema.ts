import { boolean, check, index, integer, pgTable, primaryKey, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const usersTable = pgTable("users", {
  id: varchar("id", { length: 128 }).primaryKey(),
  authUserId: varchar("auth_user_id", { length: 128 }).unique(),
  name: text("name").notNull(), email: text("email").notNull().unique(), phone: text("phone"),
  role: text("role").notNull().default("customer"), status: text("status").notNull().default("active"),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
});
export const vendorsTable = pgTable("vendors", {
  id: varchar("id", { length: 128 }).primaryKey(), slug: text("slug").notNull().unique(), name: text("name").notNull(),
  ownerUserId: varchar("owner_user_id", { length: 128 }).references(() => usersTable.id),
  handle: text("handle").notNull(), description: text("description").notNull(), publicArea: text("public_area").notNull(),
  state: text("state").notNull().default("Lagos"), category: text("category").notNull(), verified: boolean("verified").notNull().default(true),
  rating: text("rating").notNull().default("4.8"), reviewCount: integer("review_count").notNull().default(0),
  avatarUrl: text("avatar_url").notNull(), coverUrl: text("cover_url").notNull(), acceptsOrders: boolean("accepts_orders").notNull().default(true),
  fulfillmentModes: text("fulfillment_modes").notNull().default('["delivery","pickup"]'), status: text("status").notNull().default("approved"),
  cacNumber: text("cac_number"), bankName: text("bank_name"), accountNumber: text("account_number"), accountName: text("account_name"),
  kitchenAddress: text("kitchen_address"), createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const vendorDeliveryZonesTable = pgTable("vendor_delivery_zones", {
  id: varchar("id", { length: 128 }).primaryKey(), vendorId: varchar("vendor_id", { length: 128 }).references(() => vendorsTable.id).notNull(),
  areaId: varchar("area_id", { length: 128 }).notNull(), name: text("name").notNull(), state: text("state").notNull().default("Lagos"),
  enabled: boolean("enabled").notNull().default(true), deliveryFeeNgn: integer("delivery_fee_ngn").notNull().default(800),
  estimate: text("estimate").notNull().default("35–50 min"), minimumOrderNgn: integer("minimum_order_ngn").notNull().default(0),
  immediateEnabled: boolean("immediate_enabled").notNull().default(true), scheduledEnabled: boolean("scheduled_enabled").notNull().default(true),
});
export const dishesTable = pgTable("dishes", {
  id: varchar("id", { length: 128 }).primaryKey(), vendorId: varchar("vendor_id", { length: 128 }).references(() => vendorsTable.id).notNull(),
  name: text("name").notNull(), slug: text("slug").notNull(), description: text("description").notNull(), category: text("category").notNull(),
  priceNgn: integer("price_ngn").notNull(), imageUrl: text("image_url").notNull(), allergens: text("allergens").notNull().default("[]"),
  optionGroups: text("option_groups").notNull().default("[]"), isAvailable: boolean("is_available").notNull().default(true),
});
export const offersTable = pgTable("offers", {
  id: varchar("id", { length: 128 }).primaryKey(), dishId: varchar("dish_id", { length: 128 }).references(() => dishesTable.id).notNull(),
  vendorId: varchar("vendor_id", { length: 128 }).references(() => vendorsTable.id).notNull(), orderingMode: text("ordering_mode").notNull(),
  mealDropId: varchar("meal_drop_id", { length: 128 }), priceNgn: integer("price_ngn").notNull(), availability: text("availability").notNull(),
  availableFulfillment: text("available_fulfillment").notNull().default('["delivery","pickup"]'),
});
export const mealDropsTable = pgTable("meal_drops", {
  id: varchar("id", { length: 128 }).primaryKey(), vendorId: varchar("vendor_id", { length: 128 }).references(() => vendorsTable.id).notNull(),
  dishId: varchar("dish_id", { length: 128 }).references(() => dishesTable.id).notNull(), title: text("title").notNull(),
  batchDate: text("batch_date").notNull(), cutoffTime: text("cutoff_time").notNull(), portionsMax: integer("portions_max").notNull(),
  portionsReserved: integer("portions_reserved").notNull().default(0), status: text("status").notNull().default("open"),
});
export const socialPostsTable = pgTable("social_posts", {
  id: varchar("id", { length: 128 }).primaryKey(), vendorId: varchar("vendor_id", { length: 128 }).references(() => vendorsTable.id).notNull(),
  linkedOfferId: varchar("linked_offer_id", { length: 128 }).references(() => offersTable.id), caption: text("caption").notNull(),
  media: text("media").notNull(), likes: integer("likes").notNull().default(0), comments: integer("comments").notNull().default(0),
  saves: integer("saves").notNull().default(0), publishedAt: timestamp("published_at").notNull().defaultNow(),
});
export const socialPostLikesTable = pgTable("social_post_likes", {
  postId: varchar("post_id", { length: 128 }).references(() => socialPostsTable.id, { onDelete: "cascade" }).notNull(),
  userId: varchar("user_id", { length: 128 }).references(() => usersTable.id, { onDelete: "cascade" }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  primaryKey: primaryKey({ columns: [table.postId, table.userId] }),
}));
export const socialPostCommentsTable = pgTable("social_post_comments", {
  id: varchar("id", { length: 128 }).primaryKey(),
  postId: varchar("post_id", { length: 128 }).references(() => socialPostsTable.id, { onDelete: "cascade" }).notNull(),
  userId: varchar("user_id", { length: 128 }).references(() => usersTable.id, { onDelete: "cascade" }).notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  nonEmptyBody: check("social_post_comments_body_nonempty", sql`length(btrim(${table.body})) > 0`),
  postCreatedAtIdx: index("social_post_comments_post_created_at_idx").on(table.postId, table.createdAt.desc()),
}));
export const customerSavedPostsTable = pgTable("customer_saved_posts", {
  customerId: varchar("customer_id", { length: 128 }).references(() => usersTable.id).notNull(),
  postId: varchar("post_id", { length: 128 }).references(() => socialPostsTable.id).notNull(),
  savedAt: timestamp("saved_at").defaultNow().notNull(),
}, (table) => ({ primaryKey: primaryKey({ columns: [table.customerId, table.postId] }) }));
export const customerVendorFollowsTable = pgTable("customer_vendor_follows", {
  customerId: varchar("customer_id", { length: 128 }).references(() => usersTable.id).notNull(),
  vendorId: varchar("vendor_id", { length: 128 }).references(() => vendorsTable.id).notNull(),
  followedAt: timestamp("followed_at").defaultNow().notNull(),
}, (table) => ({ primaryKey: primaryKey({ columns: [table.customerId, table.vendorId] }) }));
export const ordersTable = pgTable("orders", {
  id: varchar("id", { length: 128 }).primaryKey(), reference: text("reference").notNull().unique(),
  customerId: varchar("customer_id", { length: 128 }).references(() => usersTable.id).notNull(), vendorId: varchar("vendor_id", { length: 128 }).references(() => vendorsTable.id).notNull(),
  vendorName: text("vendor_name").notNull(), totalNgn: integer("total_ngn").notNull(), subtotalNgn: integer("subtotal_ngn").notNull(),
  deliveryFeeNgn: integer("delivery_fee_ngn").notNull().default(0), packagingFeeNgn: integer("packaging_fee_ngn").notNull().default(300),
  fulfillmentMode: text("fulfillment_mode").notNull(), fulfillmentStatus: text("fulfillment_status").notNull().default("received"),
  paymentStatus: text("payment_status").notNull().default("paid"), deliveryAddress: text("delivery_address").notNull(), customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone"), paystackReference: text("paystack_reference"), items: text("items").notNull().default("[]"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const coverageHubsTable = pgTable("coverage_hubs", {
  areaId: varchar("area_id", { length: 128 }).primaryKey(), name: text("name").notNull(), state: text("state").notNull(),
  enabled: boolean("enabled").notNull().default(true), activeVendors: integer("active_vendors").notNull().default(1),
  customerDemand: text("customer_demand").notNull().default("high"), isAutoDiscovered: boolean("is_auto_discovered").notNull().default(false),
});
export const auditLogsTable = pgTable("audit_logs", {
  id: varchar("id", { length: 128 }).primaryKey(), adminName: text("admin_name").notNull(), action: text("action").notNull(),
  target: text("target").notNull(), category: text("category").notNull(), timestamp: timestamp("timestamp").defaultNow().notNull(),
});
export const platformSettingsTable = pgTable("platform_settings", {
  id: varchar("id", { length: 64 }).primaryKey(), killswitchActive: boolean("killswitch_active").notNull().default(false),
  reason: text("reason").notNull().default(""), updatedAt: timestamp("updated_at").defaultNow().notNull(), updatedBy: text("updated_by").notNull().default("system"),
});
export const paymentWebhookEventsTable = pgTable("payment_webhook_events", {
  reference: text("reference").primaryKey(), event: text("event").notNull(), receivedAt: timestamp("received_at").defaultNow().notNull(),
});
