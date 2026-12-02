import { areas, dishes, mealDrops, offers, posts, profile, vendors } from "@mealhrs/mocks";
import { runMigrations } from "./migrate";
import { closePool, getPool } from "./client";

const socialCommenterNames = [
  "Adaeze Okafor", "Tunde Balogun", "Zainab Ibrahim", "Chiamaka Eze", "Femi Adeyemi", "Kemi Adebayo", "Ifeanyi Nwosu", "Sade Williams", "Mariam Bello", "Chinedu Obi", "Temitope Ajayi", "Aisha Musa", "Nneka Okoro", "Damilola Ogunleye", "Uche Nnamdi", "Bolanle Adekunle", "Yusuf Abdullahi", "Amara Ibekwe", "Oluwaseun Adeoye", "Hauwa Garba", "Dayo Ojo", "Ngozi Umeh", "Amina Sani", "Tochukwu Emeka", "Bisola Adesina", "Kelechi Nwankwo", "Binta Usman", "Tosin Oladipo", "Ijeoma Onyekachi", "Seyi Akinola",
] as const;

const socialDemoUsers = Array.from({ length: 87 }, (_, index) => {
  const ordinal = String(index + 1).padStart(3, "0");
  return {
    id: `social-demo-user-${ordinal}`,
    name: socialCommenterNames[index % socialCommenterNames.length]!,
    email: `social-demo-user-${ordinal}@seed.mealhrs.invalid`,
  };
});
const socialCommentBodies = [
  "This looks so good.", "Adding this to my lunch list.", "The presentation is lovely.",
  "I would order this again.", "Perfect for a busy day.", "That sauce looks incredible.",
  "Saving this for later.", "Exactly what I was craving.",
] as const;

export async function seedDatabase(): Promise<void> {
  await runMigrations();
  const pool = getPool();
  try {
    await pool.query(`INSERT INTO platform_settings(id,killswitch_active,reason,updated_by) VALUES('platform',FALSE,'','system') ON CONFLICT(id) DO NOTHING`);
    await pool.query(`INSERT INTO users(id,name,email,phone,role,status) VALUES($1,$2,$3,$4,'customer','active') ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,email=EXCLUDED.email,phone=EXCLUDED.phone`, [profile?.id ?? "customer-teni", profile?.name ?? "Teni Adebayo", profile?.email ?? "teni@example.com", profile?.phone ?? null]);
    for (const user of socialDemoUsers) await pool.query(`INSERT INTO users(id,name,email,role,status) VALUES($1,$2,$3,'customer','active') ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,email=EXCLUDED.email,role=EXCLUDED.role,status=EXCLUDED.status`, [user.id, user.name, user.email]);
    for (const vendor of vendors) await pool.query(`INSERT INTO vendors(id,slug,name,handle,description,public_area,state,category,verified,rating,review_count,avatar_url,cover_url,accepts_orders,fulfillment_modes,status) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'approved') ON CONFLICT(id) DO UPDATE SET slug=EXCLUDED.slug,name=EXCLUDED.name,handle=EXCLUDED.handle,description=EXCLUDED.description,public_area=EXCLUDED.public_area,category=EXCLUDED.category,verified=EXCLUDED.verified,rating=EXCLUDED.rating,review_count=EXCLUDED.review_count,avatar_url=EXCLUDED.avatar_url,cover_url=EXCLUDED.cover_url,accepts_orders=EXCLUDED.accepts_orders,fulfillment_modes=EXCLUDED.fulfillment_modes`, [vendor.id,vendor.slug,vendor.name,vendor.handle,vendor.description,vendor.publicArea,"Lagos",vendor.category,vendor.verified,String(vendor.rating),vendor.reviewCount,vendor.avatarUrl,vendor.coverUrl,vendor.acceptsOrders,JSON.stringify(vendor.fulfillmentModes)]);
    for (const dish of dishes) { const offer = offers.find((item) => item.dishId === dish.id); await pool.query(`INSERT INTO dishes(id,vendor_id,name,slug,description,category,price_ngn,image_url,allergens,option_groups,is_available) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,TRUE) ON CONFLICT(id) DO UPDATE SET vendor_id=EXCLUDED.vendor_id,name=EXCLUDED.name,slug=EXCLUDED.slug,description=EXCLUDED.description,category=EXCLUDED.category,price_ngn=EXCLUDED.price_ngn,image_url=EXCLUDED.image_url,allergens=EXCLUDED.allergens,option_groups=EXCLUDED.option_groups,is_available=EXCLUDED.is_available`, [dish.id,dish.vendorId,dish.name,dish.slug,dish.description,dish.category,offer?.price.amount ?? 0,dish.imageUrl,JSON.stringify(dish.allergens),JSON.stringify(dish.optionGroups)]); }
    for (const offer of offers) await pool.query(`INSERT INTO offers(id,dish_id,vendor_id,ordering_mode,meal_drop_id,price_ngn,availability,available_fulfillment) VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(id) DO UPDATE SET dish_id=EXCLUDED.dish_id,vendor_id=EXCLUDED.vendor_id,ordering_mode=EXCLUDED.ordering_mode,meal_drop_id=EXCLUDED.meal_drop_id,price_ngn=EXCLUDED.price_ngn,availability=EXCLUDED.availability,available_fulfillment=EXCLUDED.available_fulfillment`, [offer.id,offer.dishId,offer.vendorId,offer.orderingMode,offer.orderingMode === "meal_drop" ? offer.mealDropId : null,offer.price.amount,JSON.stringify(offer.availability),JSON.stringify(offer.availableFulfillment)]);
    for (const drop of mealDrops) { const first = drop.items[0]; if (first) await pool.query(`INSERT INTO meal_drops(id,vendor_id,dish_id,title,batch_date,cutoff_time,portions_max,portions_reserved,status) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT(id) DO UPDATE SET vendor_id=EXCLUDED.vendor_id,dish_id=EXCLUDED.dish_id,title=EXCLUDED.title,batch_date=EXCLUDED.batch_date,cutoff_time=EXCLUDED.cutoff_time,portions_max=EXCLUDED.portions_max,portions_reserved=EXCLUDED.portions_reserved,status=EXCLUDED.status`, [drop.id,drop.vendorId,first.dishId,drop.name,drop.fulfillmentDate,drop.cutoffAt,drop.capacity,drop.capacity-drop.remainingCapacity,drop.status]); }
    for (const post of posts) await pool.query(`INSERT INTO social_posts(id,vendor_id,linked_offer_id,caption,media,likes,comments,saves,published_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT(id) DO UPDATE SET vendor_id=EXCLUDED.vendor_id,linked_offer_id=EXCLUDED.linked_offer_id,caption=EXCLUDED.caption,media=EXCLUDED.media,likes=EXCLUDED.likes,comments=EXCLUDED.comments,saves=EXCLUDED.saves,published_at=EXCLUDED.published_at`, [post.id,post.vendorId,post.linkedOfferId ?? null,post.caption,JSON.stringify(post.media),post.engagement.likes,post.engagement.comments,post.engagement.saves,post.publishedAt]);
    for (const [postIndex, post] of posts.entries()) {
      const likeCount = (postIndex * 13) % (socialDemoUsers.length + 1);
      const commentCount = (postIndex * 7) % 23;
      for (const [userIndex, user] of socialDemoUsers.slice(0, likeCount).entries()) {
        await pool.query(`INSERT INTO social_post_likes(post_id,user_id,created_at) VALUES($1,$2,$3) ON CONFLICT(post_id,user_id) DO NOTHING`, [post.id, user.id, new Date(Date.UTC(2026, 0, 1, 0, (postIndex + userIndex) % 60))]);
      }
      for (let commentIndex = 0; commentIndex < commentCount; commentIndex += 1) {
        const user = socialDemoUsers[(postIndex * 5 + commentIndex) % socialDemoUsers.length]!;
        await pool.query(`INSERT INTO social_post_comments(id,post_id,user_id,body,created_at) VALUES($1,$2,$3,$4,$5) ON CONFLICT(id) DO UPDATE SET post_id=EXCLUDED.post_id,user_id=EXCLUDED.user_id,body=EXCLUDED.body,created_at=EXCLUDED.created_at`, [`social-comment-${postIndex + 1}-${commentIndex + 1}`, post.id, user.id, socialCommentBodies[(postIndex + commentIndex) % socialCommentBodies.length], new Date(Date.UTC(2026, 0, 1 + (postIndex % 28), 12, commentIndex))]);
      }
    }
    await pool.query(`UPDATE social_posts AS post SET likes = COALESCE((SELECT COUNT(*)::INTEGER FROM social_post_likes AS post_like WHERE post_like.post_id = post.id), 0), comments = COALESCE((SELECT COUNT(*)::INTEGER FROM social_post_comments AS comment WHERE comment.post_id = post.id), 0)`);
    const demoCustomerId = profile?.id ?? "customer-teni";
    for (const post of posts.slice(0, 2)) await pool.query(`INSERT INTO customer_saved_posts(customer_id,post_id) VALUES($1,$2) ON CONFLICT(customer_id,post_id) DO NOTHING`, [demoCustomerId, post.id]);
    for (const vendor of vendors.slice(0, 2)) await pool.query(`INSERT INTO customer_vendor_follows(customer_id,vendor_id) VALUES($1,$2) ON CONFLICT(customer_id,vendor_id) DO NOTHING`, [demoCustomerId, vendor.id]);
    for (const area of areas) await pool.query(`INSERT INTO coverage_hubs(area_id,name,state,enabled) VALUES($1,$2,$3,TRUE) ON CONFLICT(area_id) DO NOTHING`, [area.id,area.name,area.state]);
  } finally {
    await closePool();
  }
}

const isSeedCli = process.argv.some((argument) => argument.replaceAll("\\", "/").endsWith("/seed.ts"));
if (isSeedCli) seedDatabase().then(() => console.log("MealHrs database seeded.")).catch((error: unknown) => { console.error(error); process.exitCode = 1; });
