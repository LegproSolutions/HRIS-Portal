import { readFileSync } from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';

type DistrictSeed = {
  name: string;
  cities: string[];
};

type StateSeed = {
  name: string;
  districts: DistrictSeed[];
};

const prisma = new PrismaClient();
const batchSize = 500;

export async function seedLocations(client: PrismaClient) {
  // Dataset derived from GeoNames (CC BY); attribution: https://www.geonames.org/
  const dataPath = path.join(__dirname, 'data', 'india_locations.json');
  const states = JSON.parse(readFileSync(dataPath, 'utf8')) as StateSeed[];
  const districtCount = states.reduce((count, state) => count + state.districts.length, 0);
  const cityCount = states.reduce(
    (count, state) => count + state.districts.reduce((sum, district) => sum + district.cities.length, 0),
    0,
  );

  if (states.length !== 36 || districtCount < 700 || cityCount < 5000) {
    throw new Error(
      `Incomplete India location dataset: ${states.length} states, ${districtCount} districts, ${cityCount} cities`,
    );
  }

  await client.$transaction(async (tx) => {
    await tx.city.deleteMany();
    await tx.district.deleteMany();
    await tx.state.deleteMany();
    await tx.state.createMany({ data: states.map(({ name }) => ({ name })) });

    const savedStates = await tx.state.findMany({ select: { id: true, name: true } });
    const stateIds = new Map(savedStates.map((state) => [state.name, state.id]));
    const districtRows = states.flatMap((state) => {
      const stateId = stateIds.get(state.name);
      if (!stateId) throw new Error(`Missing database state record for ${state.name}`);
      return state.districts.map((district) => ({ stateId, name: district.name }));
    });

    for (let index = 0; index < districtRows.length; index += batchSize) {
      await tx.district.createMany({ data: districtRows.slice(index, index + batchSize) });
    }

    const savedDistricts = await tx.district.findMany({
      select: { id: true, stateId: true, name: true },
    });
    const districtIds = new Map(
      savedDistricts.map((district) => [`${district.stateId}:${district.name}`, district.id]),
    );
    const cityRows = states.flatMap((state) => {
      const stateId = stateIds.get(state.name)!;
      return state.districts.flatMap((district) => {
        const districtId = districtIds.get(`${stateId}:${district.name}`);
        if (!districtId) throw new Error(`Missing database district record for ${district.name}`);
        return district.cities.map((name) => ({ districtId, name }));
      });
    });

    for (let index = 0; index < cityRows.length; index += batchSize) {
      await tx.city.createMany({ data: cityRows.slice(index, index + batchSize) });
    }
  }, { timeout: 120000 });

  console.log(`Seeded Indian locations: ${states.length} states, ${districtCount} districts, ${cityCount} cities.`);
}

if (require.main === module) {
  seedLocations(prisma)
    .catch((error) => {
      console.error('Failed to seed Indian location data:', error);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
