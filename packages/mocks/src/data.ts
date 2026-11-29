import {
  asAddressId,
  asAreaId,
  asDishId,
  asMealDropId,
  asOfferId,
  asOrderId,
  asSocialPostId,
  asVendorId,
  ngn,
  type Cart,
  type CustomerAddress,
  type CustomerProfile,
  type Dish,
  type GeographicArea,
  type MealDrop,
  type MenuOffer,
  type Order,
  type SocialPost,
  type Vendor,
} from "@mealhrs/domain";

export const areas: readonly GeographicArea[] = [
  { id: asAreaId("area-ikotun"), country: "NG", state: "Lagos", lga: "Alimosho", name: "Ikotun" },
  { id: asAreaId("area-egbe"), country: "NG", state: "Lagos", lga: "Alimosho", name: "Egbe" },
  { id: asAreaId("area-ikeja"), country: "NG", state: "Lagos", lga: "Ikeja", name: "Ikeja" },
];

const coreVendors: readonly Vendor[] = [
  {
    id: asVendorId("vendor-amaka"),
    slug: "amakas-kitchen",
    name: "Amaka's Kitchen",
    handle: "@AmakasKitchen",
    description: "Comforting Nigerian meals, cooked in small batches and packed with care.",
    publicArea: "Ikotun, Lagos",
    category: "Nigerian kitchen",
    verified: true,
    rating: 4.8,
    reviewCount: 86,
    avatarUrl: "/assets/hero-jollof.png",
    coverUrl: "/assets/hero-jollof.png",
    acceptsOrders: true,
    fulfillmentModes: ["delivery", "pickup"],
  },
  {
    id: asVendorId("vendor-mama-k"),
    slug: "mama-ks-soups",
    name: "Mama K's Soups",
    handle: "@MamaKsSoups",
    description: "Rich local soups and fresh swallow for planned family meals.",
    publicArea: "Egbe, Lagos",
    category: "Soups & swallow",
    verified: true,
    rating: 4.7,
    reviewCount: 52,
    avatarUrl: "/assets/egusi-pounded-yam.png",
    coverUrl: "/assets/egusi-pounded-yam.png",
    acceptsOrders: true,
    fulfillmentModes: ["delivery"],
  },
  {
    id: asVendorId("vendor-butter-crumb"),
    slug: "butter-and-crumb",
    name: "Butter & Crumb",
    handle: "@ButterAndCrumb",
    description: "Slow-fermented bread and small-batch weekend pastries.",
    publicArea: "Surulere, Lagos",
    category: "Bakery",
    verified: true,
    rating: 4.9,
    reviewCount: 41,
    avatarUrl: "/assets/bakery-drop.png",
    coverUrl: "/assets/bakery-drop.png",
    acceptsOrders: true,
    fulfillmentModes: ["pickup"],
  },
];

const coreDishes: readonly Dish[] = [
  {
    id: asDishId("dish-jollof-chicken"),
    vendorId: asVendorId("vendor-amaka"),
    name: "Jollof Rice & Chicken",
    slug: "jollof-rice-and-chicken",
    description: "Smoky party-style jollof rice with juicy grilled chicken and fresh herbs.",
    category: "Rice",
    imageUrl: "/assets/hero-jollof.png",
    allergens: [],
    optionGroups: [
      {
        id: "protein",
        name: "Choose your protein",
        required: true,
        selection: "single",
        choices: [
          { id: "chicken", name: "Grilled chicken", priceDelta: ngn(0), available: true },
          { id: "turkey", name: "Smoked turkey", priceDelta: ngn(500), available: true },
          { id: "fish", name: "Grilled fish", priceDelta: ngn(300), available: true },
        ],
      },
      {
        id: "extras",
        name: "Add something extra",
        required: false,
        selection: "multiple",
        choices: [
          { id: "plantain", name: "Fried plantain", priceDelta: ngn(500), available: true },
          { id: "extra-rice", name: "Extra rice", priceDelta: ngn(1000), available: true },
        ],
      },
    ],
  },
  {
    id: asDishId("dish-egusi"),
    vendorId: asVendorId("vendor-mama-k"),
    name: "Egusi & Pounded Yam",
    slug: "egusi-and-pounded-yam",
    description: "Deeply seasoned egusi soup with tender beef and smooth pounded yam.",
    category: "Soups",
    imageUrl: "/assets/egusi-pounded-yam.png",
    allergens: ["Melon seed"],
    optionGroups: [],
  },
  {
    id: asDishId("dish-bakery-box"),
    vendorId: asVendorId("vendor-butter-crumb"),
    name: "Saturday Bakery Box",
    slug: "saturday-bakery-box",
    description: "A weekend box of soft rolls, croissants and a seasonal sweet bake.",
    category: "Bakery",
    imageUrl: "/assets/bakery-drop.png",
    allergens: ["Gluten", "Dairy", "Egg"],
    optionGroups: [],
  },
];

const coreOffers: readonly MenuOffer[] = [
  {
    id: asOfferId("offer-jollof-now"),
    dishId: asDishId("dish-jollof-chicken"),
    vendorId: asVendorId("vendor-amaka"),
    orderingMode: "immediate",
    price: ngn(3500),
    availability: { status: "available_now", preparationEstimate: "25–35 min" },
    availableFulfillment: ["delivery", "pickup"],
  },
  {
    id: asOfferId("offer-jollof-drop"),
    dishId: asDishId("dish-jollof-chicken"),
    vendorId: asVendorId("vendor-amaka"),
    orderingMode: "meal_drop",
    mealDropId: asMealDropId("drop-sunday-jollof"),
    price: ngn(4500),
    availability: { status: "preorder", cutoffAt: "2026-11-07T18:00:00+01:00", fulfillmentWindow: "Sunday, 1:00–4:00 PM WAT" },
    availableFulfillment: ["delivery", "pickup"],
  },
  {
    id: asOfferId("offer-egusi-preorder"),
    dishId: asDishId("dish-egusi"),
    vendorId: asVendorId("vendor-mama-k"),
    orderingMode: "meal_drop",
    mealDropId: asMealDropId("drop-sunday-egusi"),
    price: ngn(4200),
    availability: { status: "preorder", cutoffAt: "2026-11-07T18:00:00+01:00", fulfillmentWindow: "Sunday, 1:00–4:00 PM WAT" },
    availableFulfillment: ["delivery"],
  },
  {
    id: asOfferId("offer-bakery-drop"),
    dishId: asDishId("dish-bakery-box"),
    vendorId: asVendorId("vendor-butter-crumb"),
    orderingMode: "meal_drop",
    mealDropId: asMealDropId("drop-saturday-bakery"),
    price: ngn(6500),
    availability: { status: "preorder", cutoffAt: "2026-11-06T18:00:00+01:00", fulfillmentWindow: "Saturday, 9:00 AM–12:00 PM WAT" },
    availableFulfillment: ["pickup"],
  },
];

const coreMealDrops: readonly MealDrop[] = [
  {
    id: asMealDropId("drop-sunday-jollof"),
    vendorId: asVendorId("vendor-amaka"),
    slug: "sunday-party-jollof",
    name: "Sunday Party Jollof Meal Drop",
    description: "A relaxed Sunday spread for the family, prepared in one fresh batch.",
    imageUrl: "/assets/hero-jollof.png",
    timezone: "Africa/Lagos",
    cutoffAt: "2026-11-07T18:00:00+01:00",
    fulfillmentDate: "2026-11-08",
    fulfillmentWindow: "1:00–4:00 PM",
    status: "open",
    capacity: 40,
    remainingCapacity: 17,
    items: [{ dishId: asDishId("dish-jollof-chicken"), offerId: asOfferId("offer-jollof-drop"), quantityLimit: 4 }],
  },
  {
    id: asMealDropId("drop-sunday-egusi"),
    vendorId: asVendorId("vendor-mama-k"),
    slug: "sunday-egusi-table",
    name: "Sunday Egusi Table",
    description: "Slow-cooked egusi and fresh pounded yam prepared for Sunday lunch.",
    imageUrl: "/assets/egusi-pounded-yam.png",
    timezone: "Africa/Lagos",
    cutoffAt: "2026-11-07T18:00:00+01:00",
    fulfillmentDate: "2026-11-08",
    fulfillmentWindow: "1:00–4:00 PM",
    status: "open",
    capacity: 30,
    remainingCapacity: 12,
    items: [{ dishId: asDishId("dish-egusi"), offerId: asOfferId("offer-egusi-preorder"), quantityLimit: 4 }],
  },
  {
    id: asMealDropId("drop-saturday-bakery"),
    vendorId: asVendorId("vendor-butter-crumb"),
    slug: "saturday-bakery-drop",
    name: "Saturday Bakery Drop",
    description: "Fresh bread and pastry boxes for a slow Saturday morning.",
    imageUrl: "/assets/bakery-drop.png",
    timezone: "Africa/Lagos",
    cutoffAt: "2026-11-06T18:00:00+01:00",
    fulfillmentDate: "2026-11-07",
    fulfillmentWindow: "9:00 AM–12:00 PM",
    status: "cutoff_passed",
    capacity: 24,
    remainingCapacity: 0,
    items: [{ dishId: asDishId("dish-bakery-box"), offerId: asOfferId("offer-bakery-drop"), quantityLimit: 2 }],
  },
];

const instantKitchenNames = [
  "Kebby's Kitchen", "A&B Foods", "Keji Cuisine", "Lagos Lunchbox", "The Yam House",
  "Suya & Sides", "Chopwell Kitchen", "The Bean Pot", "Smoky Pot", "Eko Bowl Co.",
  "Mama T's Express", "Island Chow", "Abula Avenue", "The Grill Basket", "Naija Nosh",
  "Koko & Kettle", "Street Plate Lagos", "Owambe Bites", "Good Food Hub", "The Daily Pot",
] as const;

const preorderKitchenNames = [
  "Sunday Soup Club", "Batch & Bowl", "Family Tray Kitchen", "The Weekend Pot", "Owambe Table",
  "Slow Cook Lagos", "The Rice Batch", "Home Feast Co.", "Sunday Swallow House", "Gather Kitchen",
  "The Party Pan", "Preorder Plates", "Nkwobi Night Kitchen", "Aso Ebi Catering", "Market Day Meals",
  "The Sharing Bowl", "Lagos Meal Club", "Fresh Batch Foods", "Eko Sunday Tray", "The Soup Calendar",
  "Savour Saturday", "Mama's Batch Kitchen", "The Event Plate", "Table for Four", "Weekend Wok",
  "Potluck Lagos", "The Family Kitchen", "Harvest Meal Drops", "The Sunday Spoon", "Cooked for Later",
  "Gather & Grill", "The Batch Pantry",
] as const;

const kitchenSlug = (name: string) => name
  .toLocaleLowerCase()
  .replaceAll("&", "and")
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "");

const kitchenHandle = (name: string) => `@${name.replaceAll("&", "And").replace(/[^a-zA-Z0-9]+/g, "")}`;

type MealTemplate = readonly [name: string, category: string, imageUrl: string];

const foodImages = {
  yamEgg: "/assets/yam-egg-sauce.png",
  grilledFish: "/assets/grilled-fish-chips.png",
  friedRice: "/assets/fried-rice-beef.png",
  waakye: "/assets/waakye.png",
  soup: "/assets/egusi-goat-meat.png",
  pasta: "/assets/chicken-alfredo.png",
  streetFood: "/assets/suya-platter.png",
  partyTray: "/assets/party-jollof-tray.png",
} as const;

const instantMealOptions: readonly MealTemplate[] = [
  ["Yam & Egg Sauce", "Breakfast & brunch", foodImages.yamEgg],
  ["Grilled Fish & Chips", "Grills", foodImages.grilledFish],
  ["Fried Rice & Beef", "Rice", foodImages.friedRice],
  ["Waakye with Shito & Egg", "West African", foodImages.waakye],
  ["Ofada Rice & Ayamase", "Local favourites", foodImages.partyTray],
  ["Plantain Porridge & Mackerel", "Local favourites", foodImages.soup],
  ["Chicken Shawarma Platter", "Street food", foodImages.streetFood],
  ["Ewa Agoyin & Agege Bread", "Local favourites", foodImages.yamEgg],
  ["Coconut Rice & Prawns", "Rice", foodImages.friedRice],
  ["Turkey Pepper Soup", "Soups", foodImages.soup],
  ["Asun & Fried Plantain", "Grills", foodImages.streetFood],
  ["Spaghetti Bolognese", "Pasta", foodImages.pasta],
  ["Catfish Pepper Soup", "Soups", foodImages.soup],
  ["Suya Rice Bowl", "Street food", foodImages.streetFood],
  ["Amala, Ewedu & Gbegiri", "Local favourites", foodImages.soup],
  ["Jollof Spaghetti & Chicken", "Pasta", foodImages.pasta],
  ["Boli & Fish Sauce", "Street food", foodImages.streetFood],
  ["Moi Moi, Pap & Akara", "Breakfast & brunch", foodImages.yamEgg],
  ["Seafood Okra & Eba", "Soups", foodImages.soup],
  ["Beef Stir-fry Noodles", "Noodles", foodImages.friedRice],
];

const preorderMealOptions: readonly MealTemplate[] = [
  ["Family Jollof & Grilled Chicken Tray", "Rice trays", foodImages.partyTray],
  ["Egusi, Pounded Yam & Goat Meat Pot", "Soup pots", foodImages.soup],
  ["Sunday Asun Party Pan", "Party pans", foodImages.streetFood],
  ["Ofada Rice & Assorted Meat Tray", "Rice trays", foodImages.partyTray],
  ["Seafood Okra Family Pot", "Soup pots", foodImages.soup],
  ["Coconut Rice & Chicken Tray", "Rice trays", foodImages.partyTray],
  ["Amala, Ewedu & Gbegiri Pack", "Local favourites", foodImages.soup],
  ["Small Chops Celebration Box", "Party boxes", foodImages.partyTray],
  ["Yam Porridge & Fish Family Bowl", "Family bowls", foodImages.yamEgg],
  ["Fried Rice & Beef Party Tray", "Rice trays", foodImages.friedRice],
  ["Afang Soup & Swallow Pot", "Soup pots", foodImages.soup],
  ["Grilled Fish, Chips & Coleslaw Box", "Party boxes", foodImages.grilledFish],
  ["Efo Riro & Assorted Meat Pot", "Soup pots", foodImages.soup],
  ["Chicken Alfredo Pasta Tray", "Pasta trays", foodImages.pasta],
  ["Waakye Family Brunch Box", "Family bowls", foodImages.waakye],
  ["Peppered Snail & Plantain Pan", "Party pans", foodImages.streetFood],
  ["Beans, Dodo & Catfish Bowl", "Family bowls", foodImages.soup],
  ["Banga Soup & Starch Pot", "Soup pots", foodImages.soup],
  ["Nkwobi & Palm Wine Bites Box", "Party boxes", foodImages.streetFood],
  ["Native Jollof & Smoked Fish Tray", "Rice trays", foodImages.partyTray],
  ["Chicken Shawarma Party Pack", "Party boxes", foodImages.streetFood],
  ["Edikang Ikong Family Pot", "Soup pots", foodImages.soup],
  ["Boli, Fish & Pepper Sauce Tray", "Party pans", foodImages.grilledFish],
  ["Turkey Sauce & Coconut Rice Tray", "Rice trays", foodImages.friedRice],
  ["Breakfast Yam & Egg Sauce Pack", "Brunch packs", foodImages.yamEgg],
  ["Suya Skewers & Fried Plantain Pan", "Party pans", foodImages.streetFood],
  ["Goat Meat Pepper Soup Pot", "Soup pots", foodImages.soup],
  ["Spaghetti Bolognese Family Tray", "Pasta trays", foodImages.pasta],
  ["Akara, Moi Moi & Pap Brunch Box", "Brunch packs", foodImages.yamEgg],
  ["Gizdodo & Jollof Rice Party Pan", "Party pans", foodImages.partyTray],
  ["Oha Soup & Fufu Family Pot", "Soup pots", foodImages.soup],
  ["Prawn Fried Rice Celebration Tray", "Rice trays", foodImages.friedRice],
];

const menuForKitchen = (options: readonly MealTemplate[], vendorIndex: number) =>
  [0, 1, 2].map((mealIndex) => options[(vendorIndex * 3 + mealIndex) % options.length]!);

const vendorImage = (imageNumber: number) => `/assets/vendors/vendor-${String(imageNumber).padStart(2, "0")}.jpg`;
const instantVendorImage = (vendorIndex: number) => vendorImage((vendorIndex * 3) % instantMealOptions.length + 1);
const preorderVendorImage = (vendorIndex: number) => vendorImage(21 + (vendorIndex * 3) % preorderMealOptions.length);

const generatedInstantVendors: readonly Vendor[] = instantKitchenNames.map((name, index) => ({
  id: asVendorId(`vendor-instant-${index + 1}`),
  slug: kitchenSlug(name),
  name,
  handle: kitchenHandle(name),
  description: "Freshly prepared Nigerian favourites for immediate delivery or pickup.",
  publicArea: index % 3 === 0 ? "Ikotun, Lagos" : index % 3 === 1 ? "Egbe, Lagos" : "Ikeja, Lagos",
  category: "Instant Nigerian kitchen",
  verified: true,
  rating: 4.5 + (index % 5) / 10,
  reviewCount: 18 + index * 7,
  avatarUrl: instantVendorImage(index),
  coverUrl: instantVendorImage(index),
  acceptsOrders: true,
  fulfillmentModes: ["delivery", "pickup"],
}));

const generatedPreorderVendors: readonly Vendor[] = preorderKitchenNames.map((name, index) => ({
  id: asVendorId(`vendor-preorder-${index + 1}`),
  slug: kitchenSlug(name),
  name,
  handle: kitchenHandle(name),
  description: "Planned Meal Drops prepared in scheduled batches for sharing and special occasions.",
  publicArea: index % 3 === 0 ? "Ikotun, Lagos" : index % 3 === 1 ? "Egbe, Lagos" : "Ikeja, Lagos",
  category: "Meal Drops & pre-orders",
  verified: true,
  rating: 4.5 + (index % 5) / 10,
  reviewCount: 24 + index * 6,
  avatarUrl: preorderVendorImage(index),
  coverUrl: preorderVendorImage(index),
  acceptsOrders: true,
  fulfillmentModes: ["delivery", "pickup"],
}));

const generatedInstantDishes: readonly Dish[] = generatedInstantVendors.flatMap((vendor, vendorIndex) =>
  menuForKitchen(instantMealOptions, vendorIndex).map(([name, category], mealIndex) => ({
    id: asDishId(`dish-instant-${vendorIndex + 1}-${mealIndex + 1}`),
    vendorId: vendor.id,
    name,
    slug: `${vendor.slug}-${mealIndex + 1}`,
    description: `${name}, freshly prepared by ${vendor.name} for immediate service.`,
    category,
    imageUrl: instantVendorImage(vendorIndex),
    allergens: [],
    optionGroups: [],
  })),
);

const generatedPreorderDishes: readonly Dish[] = generatedPreorderVendors.flatMap((vendor, vendorIndex) =>
  menuForKitchen(preorderMealOptions, vendorIndex).map(([name, category], mealIndex) => ({
    id: asDishId(`dish-preorder-${vendorIndex + 1}-${mealIndex + 1}`),
    vendorId: vendor.id,
    name,
    slug: `${vendor.slug}-${mealIndex + 1}`,
    description: `${name}, planned as a scheduled batch by ${vendor.name}.`,
    category,
    imageUrl: preorderVendorImage(vendorIndex),
    allergens: [],
    optionGroups: [],
  })),
);

const generatedInstantOffers: readonly MenuOffer[] = generatedInstantDishes.map((dish, index) => ({
  id: asOfferId(`offer-instant-${index + 1}`),
  dishId: dish.id,
  vendorId: dish.vendorId,
  orderingMode: "immediate",
  price: ngn(2800 + (index % 3) * 700),
  availability: { status: "available_now", preparationEstimate: "25–40 min" },
  availableFulfillment: ["delivery", "pickup"],
}));

const generatedPreorderDrops: readonly MealDrop[] = generatedPreorderDishes.map((dish, index) => {
  const dropNumber = index + 1;
  const vendor = generatedPreorderVendors[Math.floor(index / 3)]!;
  const offerId = asOfferId(`offer-preorder-${dropNumber}`);
  return {
    id: asMealDropId(`drop-preorder-${dropNumber}`),
    vendorId: vendor.id,
    slug: `${vendor.slug}-drop-${(index % 3) + 1}`,
    name: `${dish.name} Meal Drop`,
    description: `${dish.name} prepared as a pre-order batch for the next service window.`,
    imageUrl: dish.imageUrl,
    timezone: "Africa/Lagos",
    cutoffAt: "2026-12-12T18:00:00+01:00",
    fulfillmentDate: "2026-12-13",
    fulfillmentWindow: "1:00–4:00 PM",
    status: "open",
    capacity: 30 + (index % 4) * 10,
    remainingCapacity: 18 + (index % 5),
    items: [{ dishId: dish.id, offerId, quantityLimit: 4 }],
  };
});

const generatedPreorderOffers: readonly MenuOffer[] = generatedPreorderDishes.map((dish, index) => ({
  id: asOfferId(`offer-preorder-${index + 1}`),
  dishId: dish.id,
  vendorId: dish.vendorId,
  orderingMode: "meal_drop",
  mealDropId: asMealDropId(`drop-preorder-${index + 1}`),
  price: ngn(3500 + (index % 3) * 900),
  availability: { status: "preorder", cutoffAt: "2026-12-12T18:00:00+01:00", fulfillmentWindow: "Sunday, 1:00–4:00 PM WAT" },
  availableFulfillment: ["delivery", "pickup"],
}));

export const vendors: readonly Vendor[] = [...coreVendors, ...generatedInstantVendors, ...generatedPreorderVendors];
export const dishes: readonly Dish[] = [...coreDishes, ...generatedInstantDishes, ...generatedPreorderDishes];
export const offers: readonly MenuOffer[] = [...coreOffers, ...generatedInstantOffers, ...generatedPreorderOffers];
export const mealDrops: readonly MealDrop[] = [...coreMealDrops, ...generatedPreorderDrops];

const corePosts: readonly SocialPost[] = [
  {
    id: asSocialPostId("post-jollof"),
    vendorId: asVendorId("vendor-amaka"),
    caption: "Our smoky jollof is ready for lunch — cooked in small batches today.",
    publishedAt: "2026-11-07T10:20:00+01:00",
    media: { kind: "image", src: "/assets/hero-jollof.png", width: 960, height: 1280, alt: "Smoky jollof rice with grilled chicken and plantain" },
    linkedOfferId: asOfferId("offer-jollof-now"),
    engagement: { likes: 2400, comments: 148, saves: 326 },
  },
  {
    id: asSocialPostId("post-egusi"),
    vendorId: asVendorId("vendor-mama-k"),
    caption: "Egusi simmering slowly for Sunday. Pre-orders close this evening.",
    publishedAt: "2026-11-07T08:05:00+01:00",
    media: {
      kind: "carousel",
      items: [
        { kind: "image", src: "/assets/egusi-pounded-yam.png", width: 960, height: 1280, alt: "Egusi soup served with pounded yam" },
        { kind: "image", src: "/assets/hero-jollof.png", width: 960, height: 1280, alt: "Freshly prepared food ready for serving" },
        { kind: "image", src: "/assets/bakery-drop.png", width: 960, height: 1280, alt: "A carefully packed customer food order" },
      ],
    },
    linkedOfferId: asOfferId("offer-egusi-preorder"),
    engagement: { likes: 1180, comments: 64, saves: 211 },
  },
  {
    id: asSocialPostId("post-bakery"),
    vendorId: asVendorId("vendor-butter-crumb"),
    caption: "Saturday's pastry boxes are shaped, proofed and almost ready.",
    publishedAt: "2026-11-06T16:40:00+01:00",
    media: { kind: "image", src: "/assets/bakery-drop.png", width: 960, height: 1280, alt: "Fresh pastries arranged in a weekend bakery box" },
    linkedOfferId: asOfferId("offer-bakery-drop"),
    engagement: { likes: 906, comments: 38, saves: 174 },
  },
];

const generatedInstantPosts: readonly SocialPost[] = generatedInstantVendors.map((vendor, index) => {
  const menu = menuForKitchen(instantMealOptions, index);
  const mealIndex = index % menu.length;
  const meal = menu[mealIndex]!;
  return {
    id: asSocialPostId(`post-instant-${index + 1}`),
    vendorId: vendor.id,
    caption: `${vendor.name} is taking immediate orders today. Fresh ${meal[0]} is available now.`,
    publishedAt: "2026-11-28T10:00:00+01:00",
    media: {
      kind: "image",
      src: instantVendorImage(index),
      width: 960,
      height: 1280,
      alt: `A freshly prepared ${meal[0]} from ${vendor.name}`,
    },
    linkedOfferId: asOfferId(`offer-instant-${index * 3 + mealIndex + 1}`),
    engagement: { likes: 120 + index * 9, comments: 8 + (index % 12), saves: 18 + index * 3 },
  };
});

const generatedPreorderPosts: readonly SocialPost[] = generatedPreorderVendors.map((vendor, index) => {
  const menu = menuForKitchen(preorderMealOptions, index);
  const mealIndex = index % menu.length;
  const meal = menu[mealIndex]!;
  return {
    id: asSocialPostId(`post-preorder-${index + 1}`),
    vendorId: vendor.id,
    caption: `${vendor.name}'s next Meal Drop is open for pre-order. Reserve your ${meal[0]} before the cutoff.`,
    publishedAt: "2026-11-28T09:00:00+01:00",
    media: {
      kind: "image",
      src: preorderVendorImage(index),
      width: 960,
      height: 1280,
      alt: `${meal[0]} from ${vendor.name}'s Meal Drop`,
    },
    linkedOfferId: asOfferId(`offer-preorder-${index * 3 + mealIndex + 1}`),
    engagement: { likes: 95 + index * 7, comments: 6 + (index % 10), saves: 14 + index * 2 },
  };
});

export const posts: readonly SocialPost[] = [...corePosts, ...generatedInstantPosts, ...generatedPreorderPosts];

export const addresses: readonly CustomerAddress[] = [
  { id: asAddressId("address-home"), label: "Home", line1: "12 Community Road, Ikotun", areaId: asAreaId("area-ikotun"), areaName: "Ikotun", isDefault: true },
  { id: asAddressId("address-work"), label: "Work", line1: "18 Allen Avenue, Ikeja", areaId: asAreaId("area-ikeja"), areaName: "Ikeja", isDefault: false },
];

export const profile: CustomerProfile = {
  id: "customer-teni",
  name: "Teni Adebayo",
  email: "teni@example.com",
  phone: "+2348012345678",
  defaultAddressId: asAddressId("address-home"),
};

export const cart: Cart = {
  vendorId: asVendorId("vendor-amaka"),
  orderingMode: "immediate",
  items: [
    {
      id: "cart-item-jollof",
      dishId: asDishId("dish-jollof-chicken"),
      offerId: asOfferId("offer-jollof-now"),
      name: "Jollof Rice & Chicken",
      imageUrl: "/assets/hero-jollof.png",
      unitPrice: ngn(3500),
      quantity: 1,
      selectedOptions: [{ name: "Protein", value: "Grilled chicken", priceDelta: ngn(0) }],
    },
  ],
};

export const orders: readonly Order[] = [
  {
    id: asOrderId("order-mh-20481"),
    reference: "MH-20481",
    vendorId: asVendorId("vendor-amaka"),
    vendorName: "Amaka's Kitchen",
    orderingMode: "immediate",
    fulfillmentMode: "delivery",
    items: cart.items,
    addressId: asAddressId("address-home"),
    paymentStatus: "paid",
    orderStatus: "preparing",
    fulfillmentStatus: "preparing",
    fulfillmentWindow: "Today, 2:10–2:40 PM",
    subtotal: ngn(3500),
    deliveryFee: ngn(1200),
    serviceFee: ngn(250),
    total: ngn(4950),
    createdAt: "2026-11-07T12:31:00+01:00",
    events: [
      { label: "Payment confirmed", occurredAt: "12:31 PM", detail: "Your payment was verified." },
      { label: "Preparing", occurredAt: "12:38 PM", detail: "Amaka's Kitchen started preparing your meal." },
    ],
  },
  {
    id: asOrderId("order-mh-19733"),
    reference: "MH-19733",
    vendorId: asVendorId("vendor-amaka"),
    vendorName: "Amaka's Kitchen",
    orderingMode: "immediate",
    fulfillmentMode: "delivery",
    items: cart.items,
    addressId: asAddressId("address-home"),
    paymentStatus: "paid",
    orderStatus: "confirmed",
    fulfillmentStatus: "delivered",
    fulfillmentWindow: "October 24, 1:20–1:50 PM",
    subtotal: ngn(3500),
    deliveryFee: ngn(1200),
    serviceFee: ngn(250),
    total: ngn(4950),
    createdAt: "2026-10-24T12:12:00+01:00",
    events: [{ label: "Delivered", occurredAt: "1:43 PM", detail: "Order marked as delivered by the kitchen." }],
  },
];
