import type { Metadata } from "next";
import CheckoutForm from "@/components/store/CheckoutForm";
import { getCustomer } from "@/lib/auth";
import { GOVERNORATES } from "@/lib/format";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const c = await getCustomer();
  return (
    <CheckoutForm
      governorates={[...GOVERNORATES]}
      customer={
        c
          ? { name: c.name, email: c.email, phone: c.phone ?? "", governorate: c.governorate ?? "", city: c.city ?? "", address: c.address ?? "" }
          : null
      }
    />
  );
}
