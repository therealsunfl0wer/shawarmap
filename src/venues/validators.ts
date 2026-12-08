import { ValidationError } from '../shared/errors';

export interface ProposeVenueInput {
  cityId: number; createdBy: number;
  name: string; description: string; address: string;
  latitude: number; longitude: number; phone: string; website: string;
  typeIds: number[]; featureIds: number[];
  hours: { weekday: number; opensAt: string; closesAt: string }[];
  menu: { name: string; description: string; price: string }[];
}

export function validateProposal(i: ProposeVenueInput): void {
  if (!i.name.trim()) throw new ValidationError('Name is required');
  if (i.latitude < -90 || i.latitude > 90) throw new ValidationError('Latitude is out of range');
  if (i.longitude < -180 || i.longitude > 180) throw new ValidationError('Longitude is out of range');
  const days = i.hours.map((h) => h.weekday);
  if (days.some((d) => d < 1 || d > 7)) throw new ValidationError('Weekday must be between 1 and 7');
  if (new Set(days).size !== days.length) throw new ValidationError('Duplicate weekday');
  if (i.menu.some((m) => Number(m.price) < 0)) throw new ValidationError('Price cannot be negative');
}