const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('🏁 Starting complete India administrative data seeding...');

  // 1. Fetch States and Districts
  const statesUrl = 'https://raw.githubusercontent.com/sab99r/Indian-States-And-Districts/master/states-and-districts.json';
  console.log('Fetching states and districts from GitHub...');
  const statesRes = await fetch(statesUrl);
  const statesData = await statesRes.json();
  console.log(`Fetched ${statesData.states.length} states.`);

  // 2. Fetch Cities
  const citiesUrl = 'https://gist.githubusercontent.com/aakash4dev/f70974a0ce7506dada01019d21305746/raw/all-indian-cities.json';
  console.log('Fetching cities list from GitHub Gist...');
  const citiesRes = await fetch(citiesUrl);
  const citiesData = await citiesRes.json();
  console.log(`Fetched ${citiesData.length} city records.`);

  // 3. Upsert States and Districts
  const stateNameToId = {};
  const districtNameToId = {}; // Key: "StateName:DistrictName" -> ID

  for (const sObj of statesData.states) {
    const stateName = sObj.state.trim();
    
    // Upsert State
    const stateRecord = await prisma.state.upsert({
      where: { name: stateName },
      update: {},
      create: { name: stateName }
    });
    stateNameToId[stateName] = stateRecord.id;

    // Upsert Districts
    for (const dName of sObj.districts) {
      const districtName = dName.trim();
      const distRecord = await prisma.district.upsert({
        where: {
          stateId_name: {
            stateId: stateRecord.id,
            name: districtName
          }
        },
        update: {},
        create: {
          stateId: stateRecord.id,
          name: districtName
        }
      });
      districtNameToId[`${stateName}:${districtName}`] = distRecord.id;

      // Add the District name itself as a City under this district to ensure 100% coverage
      await prisma.city.upsert({
        where: {
          districtId_name: {
            districtId: distRecord.id,
            name: districtName
          }
        },
        update: {},
        create: {
          districtId: distRecord.id,
          name: districtName
        }
      });
    }
  }

  console.log('✅ States and Districts seeded successfully.');

  // 4. Seed Cities from Gist dataset
  let cityCount = 0;
  for (const cRecord of citiesData) {
    const cityName = cRecord.city?.trim();
    const districtName = cRecord.district?.trim();
    const stateName = cRecord.state?.trim();

    if (!cityName || !districtName || !stateName) continue;

    // Normalize UT/State names if there are minor mismatches
    let normalizedState = stateName;
    if (stateName === 'Orissa') normalizedState = 'Odisha';
    if (stateName === 'Uttaranchal') normalizedState = 'Uttarakhand';

    const distKey = `${normalizedState}:${districtName}`;
    const distId = districtNameToId[distKey];

    if (distId) {
      await prisma.city.upsert({
        where: {
          districtId_name: {
            districtId: distId,
            name: cityName
          }
        },
        update: {},
        create: {
          districtId: distId,
          name: cityName
        }
      });
      cityCount++;
    }
  }

  console.log(`✅ Seeded ${cityCount} specific cities from dataset.`);
  console.log('🎉 Seeding complete!');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
