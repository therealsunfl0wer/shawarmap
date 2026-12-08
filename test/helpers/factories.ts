import { rawQuery } from './db';

let seq = 0;
const n = () => ++seq;
const id = async (sql: string, p: unknown[]) => (await rawQuery(sql, p)).rows[0] as Record<string, number>;

export async function createCity(name = `City ${n()}`): Promise<number> {
  return (await id('INSERT INTO city(name, region) VALUES ($1, $2) RETURNING city_id', [name, 'Region'])).city_id;
}

export async function createUser(role: 'user' | 'moderator' | 'admin' = 'user'): Promise<number> {
  const i = n();
  return (await id(
    'INSERT INTO users(email, pass_hash, display_name, role) VALUES ($1, $2, $3, $4) RETURNING user_id',
    [`user${i}@test.local`, 'hash', `User ${i}`, role],
  )).user_id;
}

export async function createVenueType(name = `Type ${n()}`): Promise<number> {
  return (await id('INSERT INTO venue_type(name) VALUES ($1) RETURNING venue_type_id', [name])).venue_type_id;
}

export async function createVenue(o: { cityId?: number; status?: 'pending' | 'approved' | 'rejected'; createdBy?: number | null } = {}): Promise<number> {
  const i = n();
  const cityId = o.cityId ?? (await createCity());
  return (await id(
    `INSERT INTO venue(city_id, created_by, status, name, description, address, latitude, longitude, phone_number, website)
     VALUES ($1, $2, $3, $4, 'test', $5, 50.45, 30.52, '+380000000000', 'https://example.com') RETURNING venue_id`,
    [cityId, o.createdBy ?? null, o.status ?? 'pending', `Venue ${i}`, `Street ${i}`],
  )).venue_id;
}

export async function createReview(o: { venueId?: number; userId?: number; rating?: number } = {}): Promise<number> {
  const venueId = o.venueId ?? (await createVenue({ status: 'approved' }));
  const userId = o.userId ?? (await createUser());
  return (await id(
    `INSERT INTO review(venue_id, user_id, rating, text, visited_on) VALUES ($1, $2, $3, 'test', '2026-01-01') RETURNING review_id`,
    [venueId, userId, o.rating ?? 8],
  )).review_id;
}