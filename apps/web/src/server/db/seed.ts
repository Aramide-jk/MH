import { areas, dishes, mealDrops, profile, vendors } from "@mealhrs/mocks";
import { runMigrations } from "./migrate";
import { closePool, getPool } from "./client";

export async function seedDatabase(): Promise<void> {
  await runMigrations();
  const pool = getPool();
  try {
    await pool.query(`INSERT INTO platform_settings(id,killswitch_active,reason,updated_by) VALUES('platform',FALSE,'','system') ON CONFLICT(id) DO NOTHING`);
    await pool.query(`INSERT INTO users(id,name,email,phone,role,status) VALUES($1,$2,$3,$4,'customer','active') ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,email=EXCLUDED.email,phone=EXCLUDED.phone`, [profile?.id ?? "customer-teni", profile?.name ?? "Teni Adebayo", profile?.email ?? "teni@example.com", profile?.phone ?? null]);
    for (const vendor of vendors) await pool.query(`INSERT INTO vendors(id,slug,name,handle,description,public_area,state,category,verified,rating,review_count,avatar_url,cover_url,accepts_orders,fulfillment_modes,status) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'approved') ON CONFLICT(id) DO UPDATE SET slug=EXCLUDED.slug,name=EXCLUDED.name,handle=EXCLUDED.handle,description=EXCLUDED.description,public_area=EXCLUDED.public_area,category=EXCLUDED.category,verified=EXCLUDED.verified,rating=EXCLUDED.rating,review_count=EXCLUDED.review_count,avatar_url=EXCLUDED.avatar_url,cover_url=EXCLUDED.cover_url,accepts_orders=EXCLUDED.accepts_orders,fulfillment_modes=EXCLUDED.fulfillment_modes`, [vendor.id,vendor.slug,vendor.name,vendor.handle,vendor.description,vendor.publicArea,"Lagos",vendor.category,vendor.verified,String(vendor.rating),vendor.reviewCount,vendor.avatarUrl,vendor.coverUrl,vendor.acceptsOrders,JSON.stringify(vendor.fulfillmentModes)]);
    for (const dish of dishes) await pool.query(`INSERT INTO dishes(id,vendor_id,name,slug,description,category,price_ngn,image_url,allergens,option_groups,is_available) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,TRUE) ON CONFLICT(id) DO UPDATE SET vendor_id=EXCLUDED.vendor_id,name=EXCLUDED.name,slug=EXCLUDED.slug,description=EXCLUDED.description,category=EXCLUDED.category,image_url=EXCLUDED.image_url,allergens=EXCLUDED.allergens,option_groups=EXCLUDED.option_groups,is_available=EXCLUDED.is_available`, [dish.id,dish.vendorId,dish.name,dish.slug,dish.description,dish.category,0,dish.imageUrl,JSON.stringify(dish.allergens),JSON.stringify(dish.optionGroups)]);
    for (const drop of mealDrops) { const first = drop.items[0]; if (first) await pool.query(`INSERT INTO meal_drops(id,vendor_id,dish_id,title,batch_date,cutoff_time,portions_max,portions_reserved,status) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT(id) DO UPDATE SET vendor_id=EXCLUDED.vendor_id,dish_id=EXCLUDED.dish_id,title=EXCLUDED.title,batch_date=EXCLUDED.batch_date,cutoff_time=EXCLUDED.cutoff_time,portions_max=EXCLUDED.portions_max,portions_reserved=EXCLUDED.portions_reserved,status=EXCLUDED.status`, [drop.id,drop.vendorId,first.dishId,drop.name,drop.fulfillmentDate,drop.cutoffAt,drop.capacity,drop.capacity-drop.remainingCapacity,drop.status]); }
    for (const area of areas) await pool.query(`INSERT INTO coverage_hubs(area_id,name,state,enabled) VALUES($1,$2,$3,TRUE) ON CONFLICT(area_id) DO NOTHING`, [area.id,area.name,area.state]);
  } finally {
    await closePool();
  }
}

const isSeedCli = process.argv.some((argument) => argument.replaceAll("\\", "/").endsWith("/seed.ts"));
if (isSeedCli) seedDatabase().then(() => console.log("MealHrs database seeded.")).catch((error: unknown) => { console.error(error); process.exitCode = 1; });
