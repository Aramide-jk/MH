import pg from "pg";
import dotenv from "dotenv";

// `tsx` does not load Next.js environment files by itself. Load the app's
// local values first, then use `.env` only for values not already provided.
dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

export const ddlStatements = [
  `CREATE TABLE IF NOT EXISTS users (id VARCHAR(128) PRIMARY KEY,name TEXT NOT NULL,email TEXT NOT NULL UNIQUE,phone TEXT,role TEXT NOT NULL DEFAULT 'customer',status TEXT NOT NULL DEFAULT 'active',joined_at TIMESTAMP NOT NULL DEFAULT NOW())`,
  `CREATE TABLE IF NOT EXISTS vendors (id VARCHAR(128) PRIMARY KEY,slug TEXT NOT NULL UNIQUE,name TEXT NOT NULL,handle TEXT NOT NULL,description TEXT NOT NULL,public_area TEXT NOT NULL,state TEXT NOT NULL DEFAULT 'Lagos',category TEXT NOT NULL,verified BOOLEAN NOT NULL DEFAULT TRUE,rating TEXT NOT NULL DEFAULT '4.8',review_count INTEGER NOT NULL DEFAULT 0,avatar_url TEXT NOT NULL,cover_url TEXT NOT NULL,accepts_orders BOOLEAN NOT NULL DEFAULT TRUE,fulfillment_modes TEXT NOT NULL DEFAULT '["delivery","pickup"]',status TEXT NOT NULL DEFAULT 'approved',cac_number TEXT,bank_name TEXT,account_number TEXT,account_name TEXT,kitchen_address TEXT,created_at TIMESTAMP NOT NULL DEFAULT NOW())`,
  `CREATE TABLE IF NOT EXISTS vendor_delivery_zones (id VARCHAR(128) PRIMARY KEY,vendor_id VARCHAR(128) NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,area_id VARCHAR(128) NOT NULL,name TEXT NOT NULL,state TEXT NOT NULL DEFAULT 'Lagos',enabled BOOLEAN NOT NULL DEFAULT TRUE,delivery_fee_ngn INTEGER NOT NULL DEFAULT 800,estimate TEXT NOT NULL DEFAULT '35–50 min',minimum_order_ngn INTEGER NOT NULL DEFAULT 0,immediate_enabled BOOLEAN NOT NULL DEFAULT TRUE,scheduled_enabled BOOLEAN NOT NULL DEFAULT TRUE)`,
  `CREATE TABLE IF NOT EXISTS dishes (id VARCHAR(128) PRIMARY KEY,vendor_id VARCHAR(128) NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,name TEXT NOT NULL,slug TEXT NOT NULL,description TEXT NOT NULL,category TEXT NOT NULL,price_ngn INTEGER NOT NULL,image_url TEXT NOT NULL,allergens TEXT NOT NULL DEFAULT '[]',option_groups TEXT NOT NULL DEFAULT '[]',is_available BOOLEAN NOT NULL DEFAULT TRUE)`,
  `CREATE TABLE IF NOT EXISTS offers (id VARCHAR(128) PRIMARY KEY,dish_id VARCHAR(128) NOT NULL REFERENCES dishes(id) ON DELETE CASCADE,vendor_id VARCHAR(128) NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,ordering_mode TEXT NOT NULL,meal_drop_id VARCHAR(128),price_ngn INTEGER NOT NULL,availability TEXT NOT NULL,available_fulfillment TEXT NOT NULL DEFAULT '["delivery","pickup"]')`,
  `CREATE TABLE IF NOT EXISTS meal_drops (id VARCHAR(128) PRIMARY KEY,vendor_id VARCHAR(128) NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,dish_id VARCHAR(128) NOT NULL REFERENCES dishes(id) ON DELETE CASCADE,title TEXT NOT NULL,batch_date TEXT NOT NULL,cutoff_time TEXT NOT NULL,portions_max INTEGER NOT NULL,portions_reserved INTEGER NOT NULL DEFAULT 0,status TEXT NOT NULL DEFAULT 'open')`,
  `CREATE TABLE IF NOT EXISTS social_posts (id VARCHAR(128) PRIMARY KEY,vendor_id VARCHAR(128) NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,linked_offer_id VARCHAR(128) REFERENCES offers(id) ON DELETE SET NULL,caption TEXT NOT NULL,media TEXT NOT NULL,likes INTEGER NOT NULL DEFAULT 0,comments INTEGER NOT NULL DEFAULT 0,saves INTEGER NOT NULL DEFAULT 0,published_at TIMESTAMP NOT NULL DEFAULT NOW())`,
  `CREATE TABLE IF NOT EXISTS social_post_likes (post_id VARCHAR(128) NOT NULL REFERENCES social_posts(id) ON DELETE CASCADE,user_id VARCHAR(128) NOT NULL REFERENCES users(id) ON DELETE CASCADE,created_at TIMESTAMP NOT NULL DEFAULT NOW(),PRIMARY KEY(post_id,user_id))`,
  `CREATE TABLE IF NOT EXISTS social_post_comments (id VARCHAR(128) PRIMARY KEY,post_id VARCHAR(128) NOT NULL REFERENCES social_posts(id) ON DELETE CASCADE,user_id VARCHAR(128) NOT NULL REFERENCES users(id) ON DELETE CASCADE,body TEXT NOT NULL CONSTRAINT social_post_comments_body_nonempty CHECK(length(btrim(body)) > 0),created_at TIMESTAMP NOT NULL DEFAULT NOW())`,
  `CREATE TABLE IF NOT EXISTS customer_saved_posts (customer_id VARCHAR(128) NOT NULL REFERENCES users(id) ON DELETE CASCADE,post_id VARCHAR(128) NOT NULL REFERENCES social_posts(id) ON DELETE CASCADE,saved_at TIMESTAMP NOT NULL DEFAULT NOW(),PRIMARY KEY(customer_id,post_id))`,
  `CREATE TABLE IF NOT EXISTS customer_vendor_follows (customer_id VARCHAR(128) NOT NULL REFERENCES users(id) ON DELETE CASCADE,vendor_id VARCHAR(128) NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,followed_at TIMESTAMP NOT NULL DEFAULT NOW(),PRIMARY KEY(customer_id,vendor_id))`,
  `CREATE TABLE IF NOT EXISTS orders (id VARCHAR(128) PRIMARY KEY,reference TEXT NOT NULL UNIQUE,customer_id VARCHAR(128) NOT NULL REFERENCES users(id),vendor_id VARCHAR(128) NOT NULL REFERENCES vendors(id),vendor_name TEXT NOT NULL,total_ngn INTEGER NOT NULL,subtotal_ngn INTEGER NOT NULL,delivery_fee_ngn INTEGER NOT NULL DEFAULT 0,packaging_fee_ngn INTEGER NOT NULL DEFAULT 300,fulfillment_mode TEXT NOT NULL,fulfillment_status TEXT NOT NULL DEFAULT 'received',payment_status TEXT NOT NULL DEFAULT 'paid',delivery_address TEXT NOT NULL,customer_name TEXT NOT NULL,customer_phone TEXT,paystack_reference TEXT,items TEXT NOT NULL DEFAULT '[]',created_at TIMESTAMP NOT NULL DEFAULT NOW())`,
  `CREATE TABLE IF NOT EXISTS coverage_hubs (area_id VARCHAR(128) PRIMARY KEY,name TEXT NOT NULL,state TEXT NOT NULL,enabled BOOLEAN NOT NULL DEFAULT TRUE,active_vendors INTEGER NOT NULL DEFAULT 1,customer_demand TEXT NOT NULL DEFAULT 'high',is_auto_discovered BOOLEAN NOT NULL DEFAULT FALSE)`,
  `CREATE TABLE IF NOT EXISTS audit_logs (id VARCHAR(128) PRIMARY KEY,admin_name TEXT NOT NULL,action TEXT NOT NULL,target TEXT NOT NULL,category TEXT NOT NULL,timestamp TIMESTAMP NOT NULL DEFAULT NOW())`,
  `CREATE TABLE IF NOT EXISTS platform_settings (id VARCHAR(64) PRIMARY KEY,killswitch_active BOOLEAN NOT NULL DEFAULT FALSE,reason TEXT NOT NULL DEFAULT '',updated_at TIMESTAMP NOT NULL DEFAULT NOW(),updated_by TEXT NOT NULL DEFAULT 'system')`,
  `CREATE TABLE IF NOT EXISTS payment_webhook_events (reference TEXT PRIMARY KEY,event TEXT NOT NULL,received_at TIMESTAMP NOT NULL DEFAULT NOW())`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_user_id VARCHAR(128)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_auth_user_id_unique_idx ON users(auth_user_id) WHERE auth_user_id IS NOT NULL`,
  `ALTER TABLE vendors ADD COLUMN IF NOT EXISTS owner_user_id VARCHAR(128) REFERENCES users(id)`,
  `CREATE INDEX IF NOT EXISTS offers_vendor_id_idx ON offers(vendor_id)`,
  `CREATE INDEX IF NOT EXISTS offers_meal_drop_id_idx ON offers(meal_drop_id)`,
  `CREATE INDEX IF NOT EXISTS meal_drops_vendor_id_idx ON meal_drops(vendor_id)`,
  `CREATE INDEX IF NOT EXISTS social_posts_vendor_published_idx ON social_posts(vendor_id,published_at DESC)`,
  `CREATE INDEX IF NOT EXISTS social_posts_published_idx ON social_posts(published_at DESC)`,
  `CREATE INDEX IF NOT EXISTS social_post_comments_post_created_at_idx ON social_post_comments(post_id,created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS customer_saved_posts_customer_idx ON customer_saved_posts(customer_id,saved_at DESC)`,
  `CREATE INDEX IF NOT EXISTS customer_vendor_follows_customer_idx ON customer_vendor_follows(customer_id,followed_at DESC)`,
] as const;

export async function runMigrations(): Promise<void> {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required to run migrations.");
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1, ssl: process.env.DATABASE_URL.includes("localhost") ? undefined : { rejectUnauthorized: false } });
  const client = await pool.connect();
  try { await client.query("BEGIN"); for (const statement of ddlStatements) await client.query(statement); await client.query("COMMIT"); }
  catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); await pool.end(); }
}

const isMigrationCli = process.argv.some((argument) => argument.replaceAll("\\", "/").endsWith("/migrate.ts"));
if (isMigrationCli) runMigrations().then(() => console.log("MealHrs database migrated.")).catch((error: unknown) => { console.error(error); process.exitCode = 1; });
