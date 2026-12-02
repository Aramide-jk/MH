export const apiRouteMatrix = [
  ["GET", "health"],
  ["GET", "discovery/feed"], ["GET", "discovery/search"], ["GET", "discovery/saved-posts"], ["GET", "discovery/followed-vendors"],
  ["GET", "catalog/meals"], ["GET", "catalog/vendors/amakas-kitchen"], ["GET", "catalog/vendors/vendor-amaka/menu"],
  ["GET", "catalog/vendors/vendor-amaka/meal-drops"], ["GET", "catalog/dishes/dish-jollof-chicken"],
  ["GET", "catalog/offers/offer-jollof-now"], ["GET", "catalog/meal-drops/drop-sunday-jollof"],
  ["GET", "delivery/areas"], ["GET", "delivery/eligibility"], ["GET", "cart"],
  ["GET", "orders"], ["GET", "orders/order-mh-20481"], ["POST", "orders/checkout"],
  ["POST", "payments/paystack/initialize"], ["POST", "payments/paystack/webhook"],
  ["GET", "account/profile"], ["GET", "account/addresses"], ["GET", "vendor/dashboard"], ["POST", "vendor/posts"],
  ["GET", "admin/dashboard"], ["GET", "admin/killswitch"], ["POST", "admin/killswitch"],
] as const;
