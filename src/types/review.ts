export type ProductReview = {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
};

export type ProductReviews = {
  reviews: ProductReview[];
  averageRating: number | null;
  totalCount: number;
};

export type CreateReviewInput = {
  rating: number;
  comment?: string;
};

export type UpdateReviewInput = {
  rating?: number;
  comment?: string;
};
