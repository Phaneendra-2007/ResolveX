import { requireCustomer } from "@/lib/auth/guards";
import { handleApiError, ok } from "@/lib/api-response";
import { getAvailableBusinessesForCustomer } from "@/modules/customer/service";

export async function GET() {
  try {
    await requireCustomer();
    const businesses = await getAvailableBusinessesForCustomer();
    return ok({ businesses });
  } catch (error) {
    return handleApiError(error);
  }
}
