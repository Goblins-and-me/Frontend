"use server";

import { z } from "zod";

import { requireAdmin } from "@/lib/backendAuth";
import type { ListCloudinaryImageResponse } from "@/types/loadImageType";

const CloudinaryResponseSchema = z.object({
  resources: z.array(
    z.object({
      public_id: z.string(),
      secure_url: z.string(),
    }),
  ),
  next_cursor: z.string().nullable().optional(),
});

export async function listCloudnaryImage(
  cursor?: string,
): Promise<ListCloudinaryImageResponse> {
  // Server Action доступна прямым POST — проверяем права здесь, а не в layout.
  await requireAdmin();

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary credentials are not set in environment variables.");
  }

  const safeCursor = z.string().max(200).optional().parse(cursor);
  const params = new URLSearchParams({ max_results: "30" });
  if (safeCursor) {
    params.set("next_cursor", safeCursor);
  }

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/resources/image/upload?${params}`,
    {
      headers: {
        Authorization: `Basic ${btoa(`${apiKey}:${apiSecret}`)}`,
      },
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error(`Failed to fetch images from Cloudinary: ${response.statusText}`);
  }

  const parsed = CloudinaryResponseSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error("Cloudinary вернул неверный формат ответа.");
  }

  return {
    images: parsed.data.resources.map((resource) => ({
      public_id: resource.public_id,
      url: resource.secure_url,
    })),
    next_cursor: parsed.data.next_cursor ?? null,
  };
}
