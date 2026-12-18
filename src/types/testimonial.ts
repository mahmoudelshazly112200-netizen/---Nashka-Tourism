import { SoftDeleteMetadata } from './admin';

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
  softDelete?: SoftDeleteMetadata;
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
