import { getAvailableBusinessesForCustomer } from "@/modules/customer/service";
import { NewComplaintForm } from "@/components/customer/new-complaint-form";

export const dynamic = "force-dynamic";

export default async function CustomerNewComplaintPage({
  searchParams,
}: {
  searchParams: Promise<{ business?: string }>;
}) {
  const params = await searchParams;
  const businesses = await getAvailableBusinessesForCustomer();

  return <NewComplaintForm businesses={businesses} initialSlug={params.business} />;
}
