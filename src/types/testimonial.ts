export interface CustomerTestimonial {
  id: string;
  customerName: string;
  quote: string;
  rating: number;
  avatarUrl: string;
  displayOrder: number;
  isVisible: boolean;
  consentConfirmed: boolean;
  isPreviewSample?: boolean;
}

export interface TestimonialFormInput {
  customerName: string;
  quote: string;
  rating: number;
  avatarUrl: string;
  displayOrder: number;
  isVisible: boolean;
  consentConfirmed: boolean;
}
