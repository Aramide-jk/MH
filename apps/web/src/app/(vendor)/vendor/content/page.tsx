import { VendorContentView } from "@/features/vendor/operations/vendor-content-view";
import { repositories } from "@/lib/repositories";
import { hasDatabase } from "@/server/db/client";
import { notFound } from "next/navigation";

export default async function VendorContentPage() {
  const result = await repositories.vendor.getDashboard();
  if (!result.ok) notFound();
  return (
    <VendorContentView
      contentDrafts={result.data.contentDrafts}
      menu={result.data.menu}
      posts={result.data.posts}
      postInsights={result.data.postInsights}
      vendorId={result.data.vendor.id}
      canPersistPosts={hasDatabase()}
    />
  );
}
