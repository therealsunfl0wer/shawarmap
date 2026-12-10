import { ValidationError } from '../shared/errors';

export type PromotionType = 'featured' | 'offer';

export interface CreatePromotionInput {
  venueId: number;
  userId: number;
  type?: PromotionType;
  title: string;
  description: string;
  imageUrl: string;
  startsAt: Date;
  endsAt: Date;
}

export interface ApproveClaimInput {
  claimId: number;
  reviewerId: number;
  note?: string;
}

const PROMOTION_TYPES: readonly string[] = ['featured', 'offer'];

function checkId(value: number, name: string): void {
  if (!Number.isInteger(value) || value < 1) throw new ValidationError(`${name} must be a positive integer`);
}

function checkDate(value: Date, name: string): void {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) throw new ValidationError(`${name} must be a valid date`);
}

export function validatePromotionInput(i: CreatePromotionInput): void {
  checkId(i.venueId, 'venueId');
  checkId(i.userId, 'userId');
  if (typeof i.title !== 'string' || !i.title.trim()) throw new ValidationError('Title is required');
  if (typeof i.description !== 'string' || !i.description.trim()) throw new ValidationError('Description is required');
  if (typeof i.imageUrl !== 'string' || !/^https?:\/\/\S+$/i.test(i.imageUrl))
    throw new ValidationError('Image URL must start with http:// or https://');
  if (i.type !== undefined && !PROMOTION_TYPES.includes(i.type)) throw new ValidationError('Type must be featured or offer');
  checkDate(i.startsAt, 'startsAt');
  checkDate(i.endsAt, 'endsAt');
  if (i.endsAt < i.startsAt) throw new ValidationError('endsAt must not be earlier than startsAt');
}

export function validateApproveClaim(i: ApproveClaimInput): void {
  checkId(i.claimId, 'claimId');
  checkId(i.reviewerId, 'reviewerId');
  if (i.note !== undefined && typeof i.note !== 'string') throw new ValidationError('Note must be a string');
}

export function validateUserId(userId: number): void {
  checkId(userId, 'userId');
}

export function validateVenueId(venueId: number): void {
  checkId(venueId, 'venueId');
}