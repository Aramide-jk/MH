import type { FeedItem, MealListing, Page } from "@mealhrs/contracts";
import { asDishId, asMealDropId, asOfferId, asSocialPostId, asVendorId, ngn, type Dish, type DishOptionGroup, type MealDrop, type MediaAsset, type MenuOffer, type OfferAvailability, type SocialPost, type Vendor } from "@mealhrs/domain";
import { getPool } from "./client";

type VendorRow = Readonly<{ id:string; slug:string; name:string; handle:string; description:string; public_area:string; category:string; verified:boolean; rating:string; review_count:number; avatar_url:string; cover_url:string; accepts_orders:boolean; fulfillment_modes:string }>;
type MenuRow = VendorRow & Readonly<{ dish_id:string; dish_name:string; dish_slug:string; dish_description:string; dish_category:string; image_url:string; allergens:string; option_groups:string; offer_id:string; ordering_mode:string; meal_drop_id:string|null; price_ngn:number; availability:string; available_fulfillment:string }>;
type PostRow = VendorRow & Readonly<{ post_id:string; caption:string; media:string; likes:number; comments:number; saves:number; published_at:Date; dish_id:string|null; dish_name:string|null; dish_slug:string|null; dish_description:string|null; dish_category:string|null; image_url:string|null; allergens:string|null; option_groups:string|null; offer_id:string|null; ordering_mode:string|null; meal_drop_id:string|null; price_ngn:number|null; availability:string|null; available_fulfillment:string|null }>;
type DropRow = MenuRow & Readonly<{ drop_id:string; drop_title:string; batch_date:string; cutoff_time:string; portions_max:number; portions_reserved:number; drop_status:string }>;

const menuColumns = "v.*,d.id dish_id,d.name dish_name,d.slug dish_slug,d.description dish_description,d.category dish_category,d.image_url,d.allergens,d.option_groups,o.id offer_id,o.ordering_mode,o.meal_drop_id,o.price_ngn,o.availability,o.available_fulfillment";
const postColumns = "p.id post_id,p.caption,p.media,p.likes,p.comments,p.saves,p.published_at," + menuColumns;
const menuSql = (suffix: string) => `SELECT ${menuColumns} FROM offers o JOIN dishes d ON d.id=o.dish_id JOIN vendors v ON v.id=o.vendor_id ${suffix}`;

function parsed(raw:string, label:string): unknown { try { return JSON.parse(raw) as unknown; } catch { throw new Error(`Invalid ${label} stored in the database`); } }
function record(value:unknown): value is Record<string,unknown> { return typeof value === "object" && value !== null && !Array.isArray(value); }
function strings(value:unknown, label:string): readonly string[] { if (!Array.isArray(value) || !value.every((item)=>typeof item === "string")) throw new Error(`Invalid ${label} stored in the database`); return value; }
function options(value:unknown): readonly DishOptionGroup[] { if (!Array.isArray(value)) throw new Error("Invalid dish options stored in the database"); return value as readonly DishOptionGroup[]; }
function availability(value:unknown): OfferAvailability {
  if (!record(value) || typeof value.status !== "string") throw new Error("Invalid offer availability stored in the database");
  if (value.status === "available_now" && typeof value.preparationEstimate === "string") return {status:"available_now",preparationEstimate:value.preparationEstimate};
  if (value.status === "preorder" && typeof value.cutoffAt === "string" && typeof value.fulfillmentWindow === "string") return {status:"preorder",cutoffAt:value.cutoffAt,fulfillmentWindow:value.fulfillmentWindow};
  if (value.status === "unavailable" && typeof value.reason === "string") return typeof value.nextAvailableAt === "string" ? {status:"unavailable",reason:value.reason,nextAvailableAt:value.nextAvailableAt} : {status:"unavailable",reason:value.reason};
  throw new Error("Invalid offer availability stored in the database");
}
function media(value:unknown): MediaAsset {
  if (!record(value) || typeof value.kind !== "string") throw new Error("Invalid post media stored in the database");
  if (value.kind === "carousel" && Array.isArray(value.items)) { const items=value.items.map(media); if (!items.every((item)=>item.kind === "image")) throw new Error("Invalid carousel media stored in the database"); return {kind:"carousel",items}; }
  if ((value.kind === "image" || value.kind === "video") && typeof value.src === "string" && typeof value.width === "number" && typeof value.height === "number" && typeof value.alt === "string") return value.kind === "video" ? (typeof value.poster === "string" ? {kind:"video",src:value.src,width:value.width,height:value.height,alt:value.alt,poster:value.poster} : {kind:"video",src:value.src,width:value.width,height:value.height,alt:value.alt}) : {kind:"image",src:value.src,width:value.width,height:value.height,alt:value.alt};
  throw new Error("Invalid post media stored in the database");
}
function vendor(row:VendorRow):Vendor { return {id:asVendorId(row.id),slug:row.slug,name:row.name,handle:row.handle,description:row.description,publicArea:row.public_area,category:row.category,verified:row.verified,rating:Number(row.rating),reviewCount:row.review_count,avatarUrl:row.avatar_url,coverUrl:row.cover_url,acceptsOrders:row.accepts_orders,fulfillmentModes:strings(parsed(row.fulfillment_modes,"vendor fulfillment modes"),"vendor fulfillment modes") as Vendor["fulfillmentModes"]}; }
function listing(row:MenuRow):MealListing {
  const dish:Dish={id:asDishId(row.dish_id),vendorId:asVendorId(row.id),name:row.dish_name,slug:row.dish_slug,description:row.dish_description,category:row.dish_category,imageUrl:row.image_url,allergens:strings(parsed(row.allergens,"dish allergens"),"dish allergens"),optionGroups:options(parsed(row.option_groups,"dish options"))};
  const current=availability(parsed(row.availability,"offer availability")); const base={id:asOfferId(row.offer_id),dishId:dish.id,vendorId:dish.vendorId,price:ngn(row.price_ngn),availableFulfillment:strings(parsed(row.available_fulfillment,"offer fulfillment modes"),"offer fulfillment modes") as MenuOffer["availableFulfillment"]};
  const offer:MenuOffer=row.ordering_mode === "meal_drop" && row.meal_drop_id ? {...base,orderingMode:"meal_drop",mealDropId:asMealDropId(row.meal_drop_id),availability:current.status === "available_now" ? {status:"unavailable",reason:"This meal drop is not accepting orders yet."} : current} : {...base,orderingMode:"immediate",availability:current.status === "preorder" ? {status:"unavailable",reason:"This meal is only available by pre-order."} : current};
  return {dish,offer,vendor:vendor(row)};
}
function feedItem(row:PostRow):FeedItem {
  const post:SocialPost={id:asSocialPostId(row.post_id),vendorId:asVendorId(row.id),caption:row.caption,media:media(parsed(row.media,"post media")),publishedAt:row.published_at.toISOString(),...(row.offer_id ? {linkedOfferId:asOfferId(row.offer_id)} : {}),engagement:{likes:row.likes,comments:row.comments,saves:row.saves}};
  if (!row.offer_id || !row.dish_id || !row.dish_name || !row.dish_slug || !row.dish_description || !row.dish_category || !row.image_url || !row.allergens || !row.option_groups || !row.ordering_mode || row.price_ngn === null || !row.availability || !row.available_fulfillment) return {post,vendor:vendor(row)};
  const item=listing(row as MenuRow); return {post,vendor:item.vendor,dish:item.dish,offer:item.offer};
}

export async function dbVendorBySlug(slug:string):Promise<Vendor|null> { const result=await getPool().query<VendorRow>("SELECT * FROM vendors WHERE slug=$1 LIMIT 1",[slug]); return result.rows[0] ? vendor(result.rows[0]) : null; }
export async function dbVendorMenu(vendorId:string):Promise<readonly Readonly<{dish:Dish;offer:MenuOffer}>[]> { const result=await getPool().query<MenuRow>(menuSql("WHERE o.vendor_id=$1 ORDER BY d.name"),[vendorId]); return result.rows.map((row)=>{const item=listing(row);return {dish:item.dish,offer:item.offer};}); }
export async function dbListMeals():Promise<readonly MealListing[]> { const result=await getPool().query<MenuRow>(menuSql("ORDER BY d.name")); return result.rows.map(listing); }
export async function dbDish(dishId:string):Promise<MealListing|null> { const result=await getPool().query<MenuRow>(menuSql("WHERE d.id=$1 ORDER BY o.id LIMIT 1"),[dishId]); return result.rows[0] ? listing(result.rows[0]) : null; }
export async function dbOffer(offerId:string):Promise<MenuOffer|null> { const result=await getPool().query<MenuRow>(menuSql("WHERE o.id=$1 LIMIT 1"),[offerId]); return result.rows[0] ? listing(result.rows[0]).offer : null; }
export async function dbFeed(input:Readonly<{mode:"near_me"|"following"|"explore_nigeria";areaId:string;customerId:string;cursor?:string}>):Promise<Page<FeedItem>> {
  const offset=Math.max(0,Number.parseInt(input.cursor ?? "0",10)||0); const local=input.mode === "near_me"; const following=input.mode === "following";
  const result=await getPool().query<PostRow>(`SELECT ${postColumns} FROM social_posts p JOIN vendors v ON v.id=p.vendor_id LEFT JOIN offers o ON o.id=p.linked_offer_id LEFT JOIN dishes d ON d.id=o.dish_id WHERE ($1::boolean=FALSE OR EXISTS(SELECT 1 FROM coverage_hubs h WHERE h.area_id=$2 AND LOWER(v.public_area) LIKE LOWER(h.name)||',%')) AND ($3::boolean=FALSE OR EXISTS(SELECT 1 FROM customer_vendor_follows f WHERE f.customer_id=$4 AND f.vendor_id=v.id)) ORDER BY p.published_at DESC OFFSET $5 LIMIT 101`,[local,input.areaId,following,input.customerId,offset]);
  const items=result.rows.slice(0,100).map(feedItem); return {items,nextCursor:result.rows.length > 100 ? String(offset+items.length) : null};
}
export async function dbSavedPosts(customerId:string):Promise<readonly FeedItem[]> { const result=await getPool().query<PostRow>(`SELECT ${postColumns} FROM customer_saved_posts s JOIN social_posts p ON p.id=s.post_id JOIN vendors v ON v.id=p.vendor_id LEFT JOIN offers o ON o.id=p.linked_offer_id LEFT JOIN dishes d ON d.id=o.dish_id WHERE s.customer_id=$1 ORDER BY s.saved_at DESC`,[customerId]); return result.rows.map(feedItem); }
export async function dbFollowedVendors(customerId:string):Promise<readonly Vendor[]> { const result=await getPool().query<VendorRow>("SELECT v.* FROM customer_vendor_follows f JOIN vendors v ON v.id=f.vendor_id WHERE f.customer_id=$1 ORDER BY f.followed_at DESC",[customerId]); return result.rows.map(vendor); }
export async function dbSearch(input:Readonly<{query:string;areaId:string}>):Promise<Readonly<{dishes:readonly MealListing[];vendors:readonly Vendor[];posts:readonly SocialPost[]}>> {
  const term=`%${input.query.trim()}%`; const pool=getPool(); const [meals,vendors,posts]=await Promise.all([
    pool.query<MenuRow>(menuSql("JOIN coverage_hubs h ON h.area_id=$1 WHERE LOWER(v.public_area) LIKE LOWER(h.name)||',%' AND (d.name ILIKE $2 OR d.category ILIKE $2 OR v.name ILIKE $2) ORDER BY d.name"),[input.areaId,term]),
    pool.query<VendorRow>("SELECT v.* FROM vendors v JOIN coverage_hubs h ON h.area_id=$1 WHERE LOWER(v.public_area) LIKE LOWER(h.name)||',%' AND (v.name ILIKE $2 OR v.category ILIKE $2) ORDER BY v.name",[input.areaId,term]),
    pool.query<PostRow>(`SELECT ${postColumns} FROM social_posts p JOIN vendors v ON v.id=p.vendor_id LEFT JOIN offers o ON o.id=p.linked_offer_id LEFT JOIN dishes d ON d.id=o.dish_id WHERE p.caption ILIKE $1 ORDER BY p.published_at DESC`,[term]),
  ]); return {dishes:meals.rows.map(listing),vendors:vendors.rows.map(vendor),posts:posts.rows.map(feedItem).map((item)=>item.post)};
}
function drop(row:DropRow):MealDrop { const item=listing(row); const status=["upcoming","open","cutoff_passed","sold_out","cancelled"].includes(row.drop_status) ? row.drop_status as MealDrop["status"] : "open"; return {id:asMealDropId(row.drop_id),vendorId:item.vendor.id,slug:row.drop_id,name:row.drop_title,description:item.dish.description,imageUrl:item.dish.imageUrl,timezone:"Africa/Lagos",cutoffAt:row.cutoff_time,fulfillmentDate:row.batch_date,fulfillmentWindow:item.offer.availability.status === "preorder" ? item.offer.availability.fulfillmentWindow : "Scheduled delivery",status,capacity:row.portions_max,remainingCapacity:Math.max(0,row.portions_max-row.portions_reserved),items:[{dishId:item.dish.id,offerId:item.offer.id,quantityLimit:1}]}; }
const dropSql=(tail:string)=>`SELECT ${menuColumns},md.id drop_id,md.title drop_title,md.batch_date,md.cutoff_time,md.portions_max,md.portions_reserved,md.status drop_status FROM meal_drops md JOIN offers o ON o.meal_drop_id=md.id JOIN dishes d ON d.id=o.dish_id JOIN vendors v ON v.id=md.vendor_id ${tail}`;
export async function dbVendorMealDrops(vendorId:string):Promise<readonly MealDrop[]> { const result=await getPool().query<DropRow>(dropSql("WHERE md.vendor_id=$1 ORDER BY md.batch_date"),[vendorId]); return result.rows.map(drop); }
export async function dbMealDrop(mealDropId:string):Promise<Readonly<{mealDrop:MealDrop;vendor:Vendor;dishes:readonly Dish[]}>|null> { const result=await getPool().query<DropRow>(dropSql("WHERE md.id=$1 LIMIT 1"),[mealDropId]); const row=result.rows[0]; if(!row)return null; const item=listing(row); return {mealDrop:drop(row),vendor:item.vendor,dishes:[item.dish]}; }
