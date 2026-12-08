"use client";

import { useRouter } from "next/navigation";
import { createAdminProductWithOptions } from "@/app/(admin)/admin/product_card/[id]/actions";
import AdminProductForm from "@/components/admin/AdminProductForm";
import type { AdminCakeValues } from "@/services/AdminCakeService";

export default function NewProductPage() {
  const router = useRouter();

  async function handleCreate(values: AdminCakeValues) {
    await createAdminProductWithOptions({
      name: values.name,
      images: values.images,
      description: values.description,
      filling_ids: values.fillingIds,
      decoration_ids: values.decorationIds,
      minWeight: String(values.minWeight),
      maxWeight: String(values.maxWeight),
      cake_price: String(values.price),
    });

    router.push("/admin/gallery");
    router.refresh();
  }

  return <AdminProductForm mode="create" onSubmit={handleCreate} />;
}
