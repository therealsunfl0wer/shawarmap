import { withTransaction } from '../shared/tx';
import { NotFoundError } from '../shared/errors';
import { ProposeVenueInput, validateProposal } from './validators';

export async function proposeVenue(input: ProposeVenueInput) {
  validateProposal(input);

  return withTransaction(async (tx) => {
    const city = await tx.orm.public.City.where({ cityId: input.cityId }).first();
    if (!city) throw new NotFoundError(`Місто ${input.cityId} не знайдено`);

    const venue = await tx.orm.public.Venue.create({
      cityId: input.cityId, createdBy: input.createdBy, name: input.name,
      description: input.description, address: input.address,
      latitude: input.latitude, longitude: input.longitude,
      phoneNumber: input.phone, website: input.website,
    });
    const venueId = venue.venueId;

    if (input.typeIds.length)
      await tx.orm.public.VenueTypeAssignment.createAll(input.typeIds.map((venueTypeId) => ({ venueId, venueTypeId })));
    if (input.featureIds.length)
      await tx.orm.public.VenueFeature.createAll(input.featureIds.map((featureId) => ({ venueId, featureId })));
    if (input.hours.length)
      await tx.orm.public.WorkingHours.createAll(input.hours.map((h) => ({ venueId, ...h })));
    if (input.menu.length)
      await tx.orm.public.MenuItem.createAll(input.menu.map((m) => ({ venueId, ...m })));

    return tx.orm.public.Venue.where({ venueId }).include('menuItems').include('workingHours').first();
  });
}