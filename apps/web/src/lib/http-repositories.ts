import type {
  AppRepositories,
  DiscoveryRepository,
  CatalogRepository,
  DeliveryRepository,
  CommerceRepository,
  AccountRepository,
  VendorRepository,
  AdminRepository,
  SocialRepository,
  CreateVendorPostInput,
  CreateVendorPostResponse,
  Result,
} from "@mealhrs/contracts";
import { ok, fail } from "@mealhrs/contracts";
import { dispatchApi } from "@/server/api/dispatcher";

/**
 * Server Component data adapter. It uses the application service directly rather
 * than making an HTTP call back into a separately deployed API.
 */
export function createHttpRepositories(): AppRepositories {
  async function fetchApi<T>(path: string, init?: RequestInit): Promise<Result<T>> {
    try {
      const url = new URL(path.startsWith("/") ? path : `/${path}`, "http://mealhrs.internal");
      const request = new Request(url, {
        ...init,
        headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
      });
      const result = await dispatchApi(request, url.pathname.replace(/^\/api\/v1\//, "").split("/").filter(Boolean));

      if (result.status < 200 || result.status >= 300) {
        if (result.status === 404) {
          return fail({
            code: "not_found",
            message: `Resource not found at ${path}`,
            retryable: false,
          });
        }
        return fail({
          code: "invalid",
          message: `Application request failed with status ${result.status}`,
          retryable: result.status >= 500,
        });
      }
      return ok(result.body as T);
    } catch (err) {
      return fail({
        code: "network",
        message: err instanceof Error ? err.message : "Network error contacting API",
        retryable: true,
      });
    }
  }

  const discovery: DiscoveryRepository = {
    async getFeed({ mode, areaId, cursor }) {
      const params = new URLSearchParams();
      if (mode) params.set("mode", mode);
      if (areaId) params.set("areaId", areaId);
      if (cursor) params.set("cursor", cursor);
      return fetchApi(`/api/v1/discovery/feed?${params.toString()}`);
    },

    async search({ query, areaId }) {
      const params = new URLSearchParams();
      params.set("query", query);
      if (areaId) params.set("areaId", areaId);
      return fetchApi(`/api/v1/discovery/search?${params.toString()}`);
    },

    async getSavedPosts() {
      return fetchApi(`/api/v1/discovery/saved-posts`);
    },

    async getFollowedVendors() {
      return fetchApi(`/api/v1/discovery/followed-vendors`);
    },
  };

  const catalog: CatalogRepository = {
    async listMeals() {
      return fetchApi(`/api/v1/catalog/meals`);
    },

    async getVendorBySlug(slug) {
      return fetchApi(`/api/v1/catalog/vendors/${encodeURIComponent(slug)}`);
    },

    async getVendorMenu(vendorId) {
      return fetchApi(`/api/v1/catalog/vendors/${encodeURIComponent(vendorId)}/menu`);
    },

    async getVendorMealDrops(vendorId) {
      return fetchApi(`/api/v1/catalog/vendors/${encodeURIComponent(vendorId)}/meal-drops`);
    },

    async getDish(dishId) {
      return fetchApi(`/api/v1/catalog/dishes/${encodeURIComponent(dishId)}`);
    },

    async getOffer(offerId) {
      return fetchApi(`/api/v1/catalog/offers/${encodeURIComponent(offerId)}`);
    },

    async getMealDrop(mealDropId) {
      return fetchApi(`/api/v1/catalog/meal-drops/${encodeURIComponent(mealDropId)}`);
    },
  };

  const delivery: DeliveryRepository = {
    async getAreas() {
      return fetchApi(`/api/v1/delivery/areas`);
    },

    async checkEligibility({ vendorId, areaId }) {
      const params = new URLSearchParams({ vendorId, areaId });
      return fetchApi(`/api/v1/delivery/eligibility?${params.toString()}`);
    },
  };

  const commerce: CommerceRepository = {
    async getCart() {
      return fetchApi(`/api/v1/cart`);
    },

    async getOrders() {
      return fetchApi(`/api/v1/orders`);
    },

    async getOrder(orderId) {
      return fetchApi(`/api/v1/orders/${encodeURIComponent(orderId)}`);
    },
  };

  const account: AccountRepository = {
    async getProfile() {
      return fetchApi(`/api/v1/account/profile`);
    },

    async getAddresses() {
      return fetchApi(`/api/v1/account/addresses`);
    },
  };

  const social: SocialRepository = {
    async getComments(postId) {
      return fetchApi(`/api/v1/social/posts/${encodeURIComponent(postId)}/comments`);
    },
    async toggleLike(postId) {
      return fetchApi(`/api/v1/social/posts/${encodeURIComponent(postId)}/like`, { method: "POST" });
    },
    async addComment({ postId, body }) {
      return fetchApi(`/api/v1/social/posts/${encodeURIComponent(postId)}/comments`, { method: "POST", body: JSON.stringify({ body }) });
    },
  };

  const vendor: VendorRepository = {
    async getDashboard() {
      return fetchApi(`/api/v1/vendor/dashboard`);
    },
    async createPost(input: CreateVendorPostInput) {
      return fetchApi<CreateVendorPostResponse>(`/api/v1/vendor/posts`, { method: "POST", body: JSON.stringify(input) });
    },
  };

  const admin: AdminRepository = {
    async getDashboard() {
      return fetchApi(`/api/v1/admin/dashboard`);
    },
  };

  return {
    discovery,
    catalog,
    delivery,
    commerce,
    account,
    social,
    vendor,
    admin,
  };
}
