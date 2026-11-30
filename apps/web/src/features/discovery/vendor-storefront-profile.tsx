"use client";

import type { DeliveryEligibility, MealDrop, Vendor } from "@mealhrs/domain";
import { formatMoney } from "@mealhrs/domain";
import type { FeedItem, MealListing } from "@mealhrs/contracts";
import * as Dialog from "@radix-ui/react-dialog";
import { Bell, CalendarDays, Grid2X2, Info, MapPin, MessageCircle, Send, Share2, ShoppingCart, Star, Store, UserRoundPlus, UtensilsCrossed, Video, X } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Status } from "@/components/ui/status";
import { useCustomerContext } from "@/lib/customer-context";
import { useDeliveryPreview } from "@/lib/delivery-preview-context";
import { useStorefrontPreview } from "@/lib/storefront-preview-context";
import { useCustomerActivity } from "@/lib/customer-activity-context";
import { VendorStorefrontMenu } from "./vendor-storefront-menu";
import styles from "./discovery.module.css";

export function VendorStorefrontProfile({
  vendor,
  eligibility,
  initialMenu,
  initialDrops,
  initialPosts,
  now,
}: Readonly<{
  vendor: Vendor;
  eligibility: DeliveryEligibility;
  initialMenu: readonly MealListing[];
  initialDrops: readonly MealDrop[];
  initialPosts: readonly FeedItem[];
  now: string;
}>) {
  const { activeArea } = useCustomerContext();
  const deliveryPreview = useDeliveryPreview();
  const storefrontPreview = useStorefrontPreview();
  const { isVendorFollowed, toggleFollowVendor, getVendorReviews } = useCustomerActivity();

  const followed = isVendorFollowed(vendor.id);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [messageOpen, setMessageOpen] = useState(false);
  const [messageDraft, setMessageDraft] = useState("");
  const [messageFeedback, setMessageFeedback] = useState("");
  const [activeTab, setActiveTab] = useState<"posts" | "menu" | "drops" | "reviews" | "about">("posts");

  const dynamicReviews = getVendorReviews(vendor.id);
  const totalReviewCount = vendor.reviewCount + dynamicReviews.length;
  const totalPostLikes = initialPosts.reduce((sum, item) => sum + item.post.engagement.likes, 0);
  const postsByOfferId = new Map(initialPosts.flatMap((item) => item.offer ? [[item.offer.id, item] as const] : []));

  const handleShare = async () => {
    if (typeof window === "undefined") return;

    const shareData = {
      title: displayName,
      text: `Discover ${displayName} on MealHrs.`,
      url: window.location.href,
    };
    const showFeedback = (message: string) => {
      setShareFeedback(message);
      window.setTimeout(() => setShareFeedback(null), 3000);
    };
    const copyLink = async () => {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(shareData.url);
          return true;
        }
      } catch {
        // Fall through to the legacy copy path for browsers without clipboard permission.
      }

      const input = document.createElement("textarea");
      input.value = shareData.url;
      input.setAttribute("readonly", "");
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.select();
      const copied = document.execCommand("copy");
      input.remove();
      return copied;
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    showFeedback((await copyLink()) ? "Kitchen link copied" : "Could not copy the kitchen link");
  };

  const isCurrentDashboardVendor = deliveryPreview.vendorId === vendor.id;
  const storefront = isCurrentDashboardVendor
    ? storefrontPreview.storefront
    : null;
  const pickup = isCurrentDashboardVendor ? deliveryPreview.pickup : null;
  const zones = isCurrentDashboardVendor ? deliveryPreview.zones : [];

  const displayName = storefront?.displayName || vendor.name;
  const coverUrl = storefront?.coverUrl || vendor.coverUrl;
  const description = storefront?.description || vendor.description;
  const bio = storefront?.bio || storefront?.description || vendor.description;
  const acceptsOrders =
    storefront?.acceptsOrders ?? vendor.acceptsOrders;

  // Fulfillment mode derived from pickup settings if this is the active preview vendor
  const isPickupEnabled = pickup
    ? pickup.mode !== "delivery"
    : vendor.fulfillmentModes.includes("pickup");
  const isDeliveryEnabled = pickup
    ? pickup.mode !== "pickup"
    : vendor.fulfillmentModes.includes("delivery");

  const fulfillmentModeLabel = pickup
    ? pickup.mode === "both"
      ? "Delivery and pickup"
      : pickup.mode === "pickup"
        ? "Pickup only"
        : "Delivery only"
    : vendor.fulfillmentModes.join(" and ");

  const activeZones = zones.filter((zone) => zone.enabled);
  const pickupAddress =
    pickup?.pickupAddress || `${displayName} Kitchen (${vendor.publicArea})`;
  const pickupLandmark = pickup?.landmark;
  const pickupWindow = pickup?.windowNote || "Daily collection window";
  const pickupNote =
    pickup?.addressNote ||
    "Exact private directions and gate instructions appear after an eligible pickup order is confirmed.";

  // Dynamic eligibility resolution for immediate orders in active area
  const immediateEligibility =
    deliveryPreview.resolve(vendor.id, activeArea.id, "immediate")
      ?.eligibility ?? eligibility;

  const sendMessagePreview = () => {
    if (!messageDraft.trim()) return;
    setMessageFeedback("Message sent in this preview.");
    setMessageDraft("");
  };

  const selectTab = (tab: typeof activeTab) => {
    setActiveTab(tab);
    document.getElementById("store-content")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <section className={styles.kitchenProfile}>
        <div className={styles.kitchenProfileIdentity}>
          <Image className={styles.kitchenAvatar} src={vendor.avatarUrl || coverUrl} alt={`${displayName} avatar`} width={144} height={144} priority />
          <div className={styles.kitchenProfileCopy}>
            <div className={styles.kitchenProfileTitle}>
              <h1>{displayName}</h1>
              {vendor.verified ? <span className={styles.verified} aria-label="Verified">✓</span> : null}
            </div>
            <p className={styles.kitchenHandle}>{vendor.handle}</p>
            <div className={styles.kitchenStats} aria-label="Kitchen stats"><span><strong>{totalPostLikes.toLocaleString()}</strong> likes</span><span><strong>{vendor.rating.toFixed(1)} ★</strong> rating</span><span><strong>{totalReviewCount}</strong> reviews</span></div>
            <div className={`${styles.kitchenActions} ${storefront?.whatsAppPhone ? styles.kitchenActionsWithWhatsapp : styles.kitchenActionsWithoutWhatsapp}`}>
              <Button size="sm" variant={followed ? "secondary" : "primary"} onClick={() => toggleFollowVendor(vendor.id)} aria-pressed={followed}><UserRoundPlus size={15} aria-hidden="true" /><span>{followed ? "Following ✓" : "Follow"}</span></Button>
              <Button variant="secondary" size="sm" onClick={() => { setMessageFeedback(""); setMessageOpen(true); }}><MessageCircle size={14} aria-hidden="true" /><span>Message</span></Button>
              <Button variant="secondary" size="sm" onClick={() => selectTab("menu")}><ShoppingCart size={15} aria-hidden="true" /><span className={styles.kitchenCompactActionText}>Order now</span></Button>
              {storefront?.whatsAppPhone ? <a href={`https://wa.me/${storefront.whatsAppPhone.replace(/[^0-9]/g, "")}`} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp" className="button button--secondary button--sm"><MessageCircle size={14} aria-hidden="true" /><span className={styles.kitchenCompactActionText}>WhatsApp</span></a> : null}
              <Button className={styles.kitchenIconAction} variant="secondary" size="sm" onClick={handleShare} aria-label={`Share ${displayName}`}><Share2 size={17} aria-hidden="true" /></Button>
            </div>
            {shareFeedback ? <p className={styles.kitchenShareFeedback} role="status">{shareFeedback}</p> : null}
            <p className={styles.kitchenBio}>{description}</p>
            <p className={styles.kitchenMeta}><MapPin size={15} aria-hidden="true" />{vendor.publicArea}<span aria-hidden="true">|</span><Store size={15} aria-hidden="true" />{fulfillmentModeLabel}</p>
          </div>
        </div>
        <div className={styles.kitchenAvailability}><Status tone={acceptsOrders ? "success" : "neutral"}>{acceptsOrders ? "Accepting orders" : "Orders paused"}</Status></div>
      </section>

      <nav className={styles.storeTabs} aria-label="Store sections">
        <div>
          <button className={styles.storeTab} type="button" onClick={() => selectTab("posts")} aria-current={activeTab === "posts" ? "page" : undefined}><Grid2X2 size={18} aria-hidden="true" />Posts</button>
          <button className={styles.storeTab} type="button" onClick={() => selectTab("menu")} aria-current={activeTab === "menu" ? "page" : undefined}><UtensilsCrossed size={18} aria-hidden="true" />Menu</button>
          <button className={styles.storeTab} type="button" onClick={() => selectTab("drops")} aria-current={activeTab === "drops" ? "page" : undefined}><CalendarDays size={18} aria-hidden="true" />Pre-orders</button>
          <button className={styles.storeTab} type="button" onClick={() => selectTab("reviews")} aria-current={activeTab === "reviews" ? "page" : undefined}><Star size={18} aria-hidden="true" />Reviews</button>
          <button className={styles.storeTab} type="button" onClick={() => selectTab("about")} aria-current={activeTab === "about" ? "page" : undefined}><Info size={18} aria-hidden="true" />About</button>
        </div>
      </nav>

      <div id="store-content" className={`page ${styles.stackLg}`}>
        {storefront?.announcementEnabled && storefront.announcementNotice ? (
          <div className={styles.announcement} role="region" aria-label="Kitchen announcement">
            <Bell size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
            <div>
              <strong>Kitchen announcement:</strong> {storefront.announcementNotice}
            </div>
          </div>
        ) : null}

        {activeTab === "posts" ? <section id="posts" className={styles.kitchenPosts} aria-labelledby="kitchen-posts-title">
          <div className={styles.sectionTitle}><h2 id="kitchen-posts-title">Food posts</h2><span>{initialMenu.length + initialDrops.length} posts</span></div>
          <div className={styles.kitchenPostGrid}>
            {initialMenu.map(({ dish, offer }) => { const post = postsByOfferId.get(offer.id); const isVideo = post?.post.media.kind === "video"; return <a className={styles.kitchenPostTile} href={`/dishes/${dish.id}`} key={offer.id}><Image src={post?.post.media.kind === "image" ? post.post.media.src : dish.imageUrl} alt={dish.name} fill sizes="(max-width: 767px) 33vw, 240px" />{isVideo ? <aside className={styles.kitchenPostBadge}><Video size={15} aria-hidden="true" /><small>{post.post.engagement.likes.toLocaleString()}</small></aside> : null}<span className={styles.kitchenPostCopy}><strong>{dish.name}</strong><small>{post ? `${post.post.engagement.likes.toLocaleString()} likes` : formatMoney(offer.price)}</small></span></a>; })}
            {initialDrops.map((drop) => <a className={styles.kitchenPostTile} href={`/drops/${drop.id}`} key={drop.id}><Image src={drop.imageUrl} alt={drop.name} fill sizes="(max-width: 767px) 33vw, 240px" /><aside className={styles.kitchenPostBadge}><CalendarDays size={15} aria-hidden="true" /><small>Pre-order</small></aside><span className={styles.kitchenPostCopy}><strong>{drop.name}</strong><small>Meal Drop</small></span></a>)}
          </div>
        </section> : null}

        {activeTab === "menu" ? <VendorStorefrontMenu
          vendor={vendor}
          eligibility={immediateEligibility}
          initialMenu={initialMenu}
          initialDrops={initialDrops}
          now={now}
          section="menu"
        /> : null}

        {activeTab === "drops" ? <VendorStorefrontMenu
          vendor={vendor}
          eligibility={immediateEligibility}
          initialMenu={initialMenu}
          initialDrops={initialDrops}
          now={now}
          section="drops"
        /> : null}

        {activeTab === "reviews" ? <section id="reviews" className={`${styles.surface} ${styles.storeDetails}`}>
          <div className={styles.sectionTitle}>
            <h2>Verified reviews</h2>
            <strong>{vendor.rating} ★ ({totalReviewCount})</strong>
          </div>
          {dynamicReviews.map((rev) => (
            <div key={rev.id} style={{ marginBottom: 16, borderBottom: "1px solid #e2e7e3", paddingBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <strong>{rev.authorName}</strong>
                <span style={{ color: "#d97706", fontSize: "0.85rem", fontWeight: 600 }}>{"★".repeat(Math.round(rev.averageRating))} {rev.averageRating.toFixed(1)}</span>
              </div>
              <blockquote style={{ margin: "4px 0 6px" }}>“{rev.comment}”</blockquote>
              <small style={{ color: "#66736b" }}>Verified customer purchase</small>
            </div>
          ))}
          <blockquote>
            “Carefully prepared, well packed and exactly as described.”
          </blockquote>
          <p>— Teni, verified purchase</p>
        </section> : null}

        {activeTab === "about" ? <section id="about" className={`${styles.surface} ${styles.storeDetails}`}>
          <h2>About</h2>
          <p>{bio}</p>

          <div className={styles.aboutGrid}>
            {isDeliveryEnabled ? (
              <div className={styles.aboutCard}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <MapPin size={18} style={{ color: "#1f6b45" }} />
                  <h3 style={{ margin: 0 }}>Delivery coverage</h3>
                </div>
                <p style={{ margin: "0 0 10px" }}>
                  Delivery is fulfilled and dispatched directly by {displayName}.
                </p>
                {activeZones.length > 0 ? (
                  <ul className={styles.aboutList}>
                    {activeZones.map((zone) => (
                      <li key={zone.areaId}>
                        <strong>{zone.name}</strong> · {zone.estimate} · {formatMoney(zone.deliveryFee)}
                        {zone.minimumOrder.amount > 0
                          ? ` (Min order ${formatMoney(zone.minimumOrder)})`
                          : ""}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p style={{ margin: 0, color: "#66736b", fontSize: "0.75rem" }}>
                    Serves {vendor.publicArea} and nearby neighborhoods.
                  </p>
                )}
              </div>
            ) : null}

            {isPickupEnabled ? (
              <div className={styles.aboutCard}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <Store size={18} style={{ color: "#1f6b45" }} />
                  <h3 style={{ margin: 0 }}>Pickup &amp; collection</h3>
                </div>
                <p style={{ margin: "0 0 10px" }}>
                  Direct collection from the kitchen is enabled for this food business.
                </p>
                <div className={styles.aboutFacts}>
                  <div>
                    <small>Collection hours</small>
                    <strong>{pickupWindow}</strong>
                  </div>
                  <div>
                    <small>Pickup address</small>
                    <strong>{pickupAddress}</strong>
                  </div>
                  {pickupLandmark ? (
                    <div>
                      <small>Landmark</small>
                      <strong>{pickupLandmark}</strong>
                    </div>
                  ) : null}
                  <div>
                    <small>Directions &amp; privacy</small>
                    <p>{pickupNote}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className={styles.aboutCard}>
                <h3 style={{ margin: "0 0 8px" }}>Pickup policy</h3>
                <p style={{ margin: 0 }}>
                  This kitchen is delivery-only. Customer pickup is not available.
                </p>
              </div>
            )}
          </div>
        </section> : null}
      </div>
      <Dialog.Root open={messageOpen} onOpenChange={setMessageOpen}>
        <Dialog.Portal><Dialog.Overlay className={styles.sheetBackdrop}><Dialog.Content className={styles.sheet} aria-describedby="kitchen-message-description"><Dialog.Close className={styles.sheetClose} aria-label="Close message"><X /></Dialog.Close><p className={styles.eyebrow}>Message kitchen</p><Dialog.Title asChild><h2>{displayName}</h2></Dialog.Title><Dialog.Description id="kitchen-message-description" className={styles.small}>Ask about ingredients, portion sizes, pickup, or an upcoming Meal Drop. This is a frontend preview.</Dialog.Description><form className={styles.messageForm} onSubmit={(event) => { event.preventDefault(); sendMessagePreview(); }}><label className="sr-only" htmlFor="kitchen-message">Message {displayName}</label><textarea id="kitchen-message" className={styles.textarea} value={messageDraft} onChange={(event) => setMessageDraft(event.target.value)} placeholder="Write a message" maxLength={500} /><Button type="submit" disabled={!messageDraft.trim()}><Send size={15} aria-hidden="true" />Send</Button></form>{messageFeedback ? <p className={styles.messageFeedback} role="status">{messageFeedback}</p> : null}</Dialog.Content></Dialog.Overlay></Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
