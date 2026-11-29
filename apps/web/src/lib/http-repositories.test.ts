import { describe, expect, it } from "vitest";
import { asAreaId, asVendorId } from "@mealhrs/domain";
import { createHttpRepositories } from "./http-repositories";

describe("createHttpRepositories", () => {
  it("loads discovery data through the integrated application service", async () => {
    const result = await createHttpRepositories().discovery.getFeed({
      mode: "explore_nigeria",
      areaId: asAreaId("area-ikotun"),
      cursor: "1",
    });

    expect(result.ok).toBe(true);
    if (result.ok) expect(Array.isArray(result.data.items)).toBe(true);
  });

  it("keeps search and delivery calls typed without an external API URL", async () => {
    const repositories = createHttpRepositories();
    const [search, eligibility] = await Promise.all([
      repositories.discovery.search({ query: "party jollof & dodo", areaId: asAreaId("area-ikotun") }),
      repositories.delivery.checkEligibility({ vendorId: asVendorId("vendor-amaka"), areaId: asAreaId("area-ikotun") }),
    ]);

    expect(search.ok).toBe(true);
    expect(eligibility.ok).toBe(true);
    if (eligibility.ok) expect(eligibility.data.status).toBe("eligible");
  });

  it("maps missing resources to the repository not_found result", async () => {
    const result = await createHttpRepositories().catalog.getVendorBySlug("not-found");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("not_found");
  });

  it("loads customer, vendor, and admin read models in-process", async () => {
    const repositories = createHttpRepositories();
    const [profile, vendor, admin] = await Promise.all([
      repositories.account.getProfile(),
      repositories.vendor.getDashboard(),
      repositories.admin.getDashboard(),
    ]);

    expect(profile.ok).toBe(true);
    expect(vendor.ok).toBe(true);
    expect(admin.ok).toBe(true);
  });
});
