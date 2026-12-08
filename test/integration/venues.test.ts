import { describe, it, expect } from 'vitest';
import { rawQuery, useCleanDb } from '../helpers/db';
import { createCity, createUser, createVenueType } from '../helpers/factories';
import { proposeVenue } from '../../src/venues/service';
import { ForeignKeyError, ValidationError } from '../../src/shared/errors';

useCleanDb();
const count = async (t: string) => (await rawQuery(`SELECT COUNT(*)::int AS n FROM ${t}`)).rows[0].n;

const base = (cityId: number, createdBy: number, typeIds: number[]) => ({
  cityId, createdBy, name: 'Test', description: 'd', address: 'a',
  latitude: 50.4, longitude: 30.5, phone: '+380000000000', website: 'https://x.test',
  typeIds, featureIds: [] as number[],
  hours: [{ weekday: 1, opensAt: '09:00:00', closesAt: '21:00:00' }],
  menu: [{ name: 'Shawarma', description: 'classic', price: '120.00' }],
});

describe('proposeVenue', () => {
  it('creates a venue with types, hours, and menu', async () => {
    const city = await createCity(), user = await createUser(), type = await createVenueType();
    const v: any = await proposeVenue(base(city, user, [type]));
    expect(v.status).toBe('pending');
    expect(v.menuItems).toHaveLength(1);
    expect(v.workingHours).toHaveLength(1);
  });

  it('ROLLBACK: non-existent type leaves no partial data', async () => {
    const city = await createCity(), user = await createUser();
    await expect(proposeVenue(base(city, user, [9999]))).rejects.toBeInstanceOf(ForeignKeyError);
    expect(await count('venue')).toBe(0);
    expect(await count('menu_item')).toBe(0);
  });

  it('validation: invalid coordinates do not reach the DB', async () => {
    const city = await createCity(), user = await createUser();
    await expect(proposeVenue({ ...base(city, user, []), latitude: 100 })).rejects.toBeInstanceOf(ValidationError);
    expect(await count('venue')).toBe(0);
  });
});