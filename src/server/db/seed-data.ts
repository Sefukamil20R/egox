/**
 * Illustrative sample dataset for E-GOX.
 *
 * Everything here is fictional: projects, contributors, monitoring notes and
 * status history. Place names are real Ethiopian localities used for
 * orientation; coordinates are approximate and do not mark real sites.
 * Species are native or long-established in the regions where they appear,
 * and planting dates follow the main (kiremt, June–September) or, in the
 * south, the belg (February–May) rains.
 *
 * The data tells one connected story (see docs/IMPLEMENTATION_PLAN.md §7).
 * Its coherence rules are enforced by seed-data.test.ts.
 */
import type { MonitoringEventInput, ProjectInput, TreeInput } from "@/domain/schemas";

export type SeedProject = ProjectInput & { slug: string };

export type SeedTree = Omit<TreeInput, "projectId"> & {
  publicId: string;
  projectSlug: string;
  events: MonitoringEventInput[];
};

export type SeedStatusChange = {
  record: { type: "project"; slug: string } | { type: "tree"; publicId: string };
  fromStatus: string;
  toStatus: string;
  changedOn: string;
  note: string;
};

export const SEED_PROJECTS: SeedProject[] = [
  {
    slug: "entoto-ridge-native-canopy",
    name: "Entoto Ridge Native Canopy",
    summary:
      "Re-establishing native highland trees on degraded slopes above Addis Ababa, alongside existing eucalyptus stands.",
    description:
      "Volunteers plant and look after native highland species (juniper, hagenia and wild olive) on slopes where native forest has been thinned over decades.\n\nPlanting follows the main rains, and each tree is checked during the following dry season, when young seedlings are most at risk.",
    category: "reforestation",
    status: "in_progress",
    region: "Addis Ababa",
    locality: "Entoto hills, northern edge of the city",
    latitude: 9.095,
    longitude: 38.765,
    startDate: "2024-06-15",
  },
  {
    slug: "sidama-shade-coffee-agroforestry",
    name: "Sidama Shade-Coffee Agroforestry",
    summary:
      "Planting native shade trees among smallholder coffee to protect soils and moderate temperatures under the canopy.",
    description:
      "Coffee in the Sidama highlands has traditionally grown under a canopy of native trees. This project plants wanza, bisana and albizia among young coffee rows on hillside smallholdings.\n\nEach household looks after its own trees, and a youth group carries out the seasonal monitoring visits.",
    category: "agroforestry",
    status: "in_progress",
    region: "Sidama",
    locality: "Hillside smallholdings near Aleta Wondo",
    latitude: 6.6,
    longitude: 38.42,
    startDate: "2024-06-01",
  },
  {
    slug: "konso-terrace-moringa-belt",
    name: "Konso Terrace Moringa Belt",
    summary:
      "Adding African moringa along the edges of stone terraces, timed to the belg rains of southern Ethiopia.",
    description:
      "Konso's stone terraces hold soil and water on steep slopes. This project plants African moringa, a fast-growing native tree with edible leaves, along terrace edges.\n\nThe record keeps every tree, including one that was lost to termite damage, so the history stays complete.",
    category: "agroforestry",
    status: "in_progress",
    region: "South Ethiopia",
    locality: "Stone-terraced slopes near Karat-Konso",
    latitude: 5.33,
    longitude: 37.43,
    startDate: "2025-03-20",
  },
  {
    slug: "rift-valley-faidherbia-parkland",
    name: "Rift Valley Faidherbia Parkland",
    summary:
      "Establishing faidherbia trees in cropland, where their leaf fall in the rainy season enriches the soil beneath crops.",
    description:
      "Faidherbia sheds its leaves during the rains and is in leaf during the dry season, so it shades crops little while they grow. This project planted young trees in cropland edges.\n\nThe project is paused: after a dry belg season, new planting was deferred to the next main rains. Existing trees are still checked, less often.",
    category: "agroforestry",
    status: "paused",
    region: "Oromia",
    locality: "Cropland near Batu (Ziway)",
    latitude: 7.93,
    longitude: 38.72,
    startDate: "2024-07-01",
  },
  {
    slug: "dire-dawa-schoolyard-greening",
    name: "Dire Dawa Schoolyard Greening",
    summary:
      "Drought-tolerant native trees for shade in a primary school compound, now cared for by the school's eco club.",
    description:
      "Students and teachers planted umbrella thorn and desert date, two lowland species suited to Dire Dawa's hot, dry climate, around the school grounds.\n\nPlanting and the first two years of care are complete, and the trees have been handed over to the school's eco club.",
    category: "urban_greening",
    status: "completed",
    region: "Dire Dawa",
    locality: "Primary school grounds, eastern Dire Dawa",
    latitude: 9.59,
    longitude: 41.87,
    startDate: "2023-07-10",
    endDate: "2025-06-30",
  },
  {
    slug: "hawassa-lakeside-climate-classroom",
    name: "Hawassa Lakeside Climate Classroom",
    summary:
      "Weekend outdoor sessions on watersheds, wetlands and tree care, held on the shore of Lake Hawassa.",
    description:
      "A season of free outdoor sessions for secondary students covered how lakes, wetlands and catchment trees are connected, and how to monitor a young tree.\n\nThe programme ran from January to November 2025. It has no tree records of its own.",
    category: "climate_education",
    status: "completed",
    region: "Sidama",
    locality: "Lakeshore park, Hawassa",
    latitude: 7.05,
    longitude: 38.47,
    startDate: "2025-01-15",
    endDate: "2025-11-30",
  },
  {
    slug: "semera-solar-nursery-irrigation",
    name: "Semera Solar Nursery Irrigation",
    summary:
      "A small solar-powered pump supplying drip irrigation to a tree seedling nursery in the Afar lowlands.",
    description:
      "Raising seedlings in a hot lowland climate depends on a reliable water supply. This project installs a solar-powered pump and drip lines for a community seedling nursery.\n\nIt supports future planting rather than planting trees itself, so it has no tree records.",
    category: "clean_energy",
    status: "in_progress",
    region: "Afar",
    locality: "Seedling nursery outside Semera",
    latitude: 11.79,
    longitude: 41.0,
    startDate: "2025-10-01",
  },
  {
    slug: "lake-tana-shoreline-buffer",
    name: "Lake Tana Shoreline Buffer",
    summary:
      "A planned strip of native trees and grasses along the southern shore of Lake Tana to reduce erosion into the lake.",
    description:
      "The plan is to establish a vegetated buffer on shoreline plots where soil washes into the lake during heavy rains.\n\nField work is scheduled to begin with the 2027 main rains. No trees have been planted yet.",
    category: "watershed_restoration",
    status: "planned",
    region: "Amhara",
    locality: "Southern shore near Bahir Dar",
    latitude: 11.57,
    longitude: 37.4,
    startDate: "2027-06-15",
  },
  {
    slug: "jimma-forest-edge-restoration",
    name: "Jimma Forest Edge Restoration",
    summary:
      "A planned restoration of native trees along a degraded forest margin in the humid highlands west of Jimma.",
    description:
      "The project will replant gaps along a forest edge where clearing has opened the canopy, using native species from local nurseries.\n\nPlanting is planned for the 2027 main rains. No trees have been planted yet.",
    category: "reforestation",
    status: "planned",
    region: "Oromia",
    locality: "Forest margin west of Jimma",
    latitude: 7.68,
    longitude: 36.79,
    startDate: "2027-07-01",
  },
];

export const SEED_TREES: SeedTree[] = [
  // Entoto Ridge Native Canopy
  {
    publicId: "EGX-T-7JP2KQ",
    projectSlug: "entoto-ridge-native-canopy",
    species: "Juniperus procera",
    commonName: "African pencil cedar",
    plantedOn: "2024-07-12",
    region: "Addis Ababa",
    locality: "Upper slope, Entoto hills",
    latitude: 9.097,
    longitude: 38.762,
    contributorName: "Entoto Morning Planters",
    status: "healthy",
    events: [
      {
        observedOn: "2024-07-12",
        condition: "planted",
        note: "Planted as a nursery seedling, about 40 cm tall, with a mulch ring.",
        recordedBy: "Entoto volunteer monitor",
      },
      {
        observedOn: "2024-10-20",
        condition: "establishing",
        note: "New growth at the leader; soil still moist after the rains.",
        recordedBy: "Entoto volunteer monitor",
      },
      {
        observedOn: "2025-03-15",
        condition: "establishing",
        note: "Dry-season check: foliage intact, mulch replenished.",
        recordedBy: "Entoto volunteer monitor",
      },
      {
        observedOn: "2025-09-28",
        condition: "healthy",
        note: "About 90 cm tall, firmly rooted, no browsing damage.",
        recordedBy: "Entoto volunteer monitor",
      },
      {
        observedOn: "2026-09-30",
        condition: "healthy",
        note: "About 1.4 m tall; crown filling out evenly.",
        recordedBy: "Entoto volunteer monitor",
      },
    ],
  },
  {
    publicId: "EGX-T-H4G9WX",
    projectSlug: "entoto-ridge-native-canopy",
    species: "Hagenia abyssinica",
    commonName: "Kosso",
    plantedOn: "2024-07-12",
    region: "Addis Ababa",
    locality: "Upper slope, Entoto hills",
    latitude: 9.093,
    longitude: 38.768,
    contributorName: "Entoto Morning Planters",
    status: "needs_attention",
    events: [
      {
        observedOn: "2024-07-12",
        condition: "planted",
        note: "Planted as a nursery seedling, about 35 cm tall.",
        recordedBy: "Entoto volunteer monitor",
      },
      {
        observedOn: "2024-11-02",
        condition: "establishing",
        note: "Two new leaf pairs; stake holding well.",
        recordedBy: "Entoto volunteer monitor",
      },
      {
        observedOn: "2025-09-28",
        condition: "healthy",
        note: "About 1 m tall with broad, healthy leaves.",
        recordedBy: "Entoto volunteer monitor",
      },
      {
        observedOn: "2026-02-18",
        condition: "needs_attention",
        note: "Leaf scorch on upper shoots after an extended dry spell; watering scheduled.",
        recordedBy: "Entoto volunteer monitor",
      },
      {
        observedOn: "2026-04-05",
        condition: "needs_attention",
        note: "Partial recovery after the small rains; kept under observation.",
        recordedBy: "Entoto volunteer monitor",
      },
    ],
  },
  {
    publicId: "EGX-T-N3V8RA",
    projectSlug: "entoto-ridge-native-canopy",
    species: "Olea europaea subsp. cuspidata",
    commonName: "African wild olive",
    plantedOn: "2025-07-05",
    region: "Addis Ababa",
    locality: "Lower slope, Entoto hills",
    latitude: 9.091,
    longitude: 38.771,
    contributorName: "Yeka Neighbourhood Volunteers",
    status: "establishing",
    events: [
      {
        observedOn: "2025-07-05",
        condition: "planted",
        note: "Planted as a nursery seedling, about 30 cm tall.",
        recordedBy: "Entoto volunteer monitor",
      },
      {
        observedOn: "2025-10-12",
        condition: "establishing",
        note: "Survived the rains; a few new leaves at the tip.",
        recordedBy: "Entoto volunteer monitor",
      },
      {
        observedOn: "2026-03-20",
        condition: "establishing",
        note: "Slow but steady growth, as expected for this species.",
        recordedBy: "Entoto volunteer monitor",
      },
    ],
  },

  // Sidama Shade-Coffee Agroforestry (featured story)
  {
    publicId: "EGX-T-W4NZ2A",
    projectSlug: "sidama-shade-coffee-agroforestry",
    species: "Cordia africana",
    commonName: "Wanza",
    plantedOn: "2024-06-28",
    region: "Sidama",
    locality: "Coffee smallholding near Aleta Wondo",
    latitude: 6.602,
    longitude: 38.418,
    contributorName: "Wanza Grove Youth Circle",
    status: "healthy",
    events: [
      {
        observedOn: "2024-06-28",
        condition: "planted",
        note: "Planted as shade for a young coffee row; seedling about 50 cm tall.",
        recordedBy: "Sidama youth monitor",
      },
      {
        observedOn: "2024-09-30",
        condition: "establishing",
        note: "Came through the first rains; staked against wind.",
        recordedBy: "Sidama youth monitor",
      },
      {
        observedOn: "2025-01-22",
        condition: "establishing",
        note: "Dry-season check: some leaf drop, normal for this species; stem firm.",
        recordedBy: "Sidama youth monitor",
      },
      {
        observedOn: "2025-06-15",
        condition: "healthy",
        note: "About 1.6 m tall; first side branches forming.",
        recordedBy: "Sidama youth monitor",
      },
      {
        observedOn: "2025-12-10",
        condition: "healthy",
        note: "About 2.3 m tall; starting to shade the coffee row.",
        recordedBy: "Sidama youth monitor",
      },
      {
        observedOn: "2026-10-05",
        condition: "healthy",
        note: "About 3.1 m tall; canopy gives partial shade over three coffee bushes.",
        recordedBy: "Sidama youth monitor",
      },
    ],
  },
  {
    publicId: "EGX-T-B6SN7T",
    projectSlug: "sidama-shade-coffee-agroforestry",
    species: "Croton macrostachyus",
    commonName: "Bisana",
    plantedOn: "2024-06-28",
    region: "Sidama",
    locality: "Coffee smallholding near Aleta Wondo",
    latitude: 6.598,
    longitude: 38.423,
    contributorName: "Wanza Grove Youth Circle",
    status: "healthy",
    events: [
      {
        observedOn: "2024-06-28",
        condition: "planted",
        note: "Planted at the upper edge of the coffee plot.",
        recordedBy: "Sidama youth monitor",
      },
      {
        observedOn: "2024-10-14",
        condition: "establishing",
        note: "Rooted well; fast early growth.",
        recordedBy: "Sidama youth monitor",
      },
      {
        observedOn: "2025-06-15",
        condition: "healthy",
        note: "About 1.9 m tall; healthy foliage.",
        recordedBy: "Sidama youth monitor",
      },
      {
        observedOn: "2026-06-20",
        condition: "healthy",
        note: "About 3 m tall; lower branches pruned to let light reach the coffee.",
        recordedBy: "Sidama youth monitor",
      },
    ],
  },
  {
    publicId: "EGX-T-A9GM3F",
    projectSlug: "sidama-shade-coffee-agroforestry",
    species: "Albizia gummifera",
    plantedOn: "2025-06-20",
    region: "Sidama",
    locality: "Coffee smallholding near Aleta Wondo",
    latitude: 6.605,
    longitude: 38.42,
    contributorName: "Aleta Wondo Smallholder Household",
    status: "establishing",
    events: [
      {
        observedOn: "2025-06-20",
        condition: "planted",
        note: "Planted between two older coffee bushes.",
        recordedBy: "Sidama youth monitor",
      },
      {
        observedOn: "2025-09-25",
        condition: "establishing",
        note: "Leaves healthy; growth still modest.",
        recordedBy: "Sidama youth monitor",
      },
      {
        observedOn: "2026-05-14",
        condition: "establishing",
        note: "About 80 cm tall; no pest damage seen.",
        recordedBy: "Sidama youth monitor",
      },
    ],
  },

  // Konso Terrace Moringa Belt
  {
    publicId: "EGX-T-M5KR8Y",
    projectSlug: "konso-terrace-moringa-belt",
    species: "Moringa stenopetala",
    commonName: "African moringa",
    plantedOn: "2025-04-08",
    region: "South Ethiopia",
    locality: "Terrace edge near Karat-Konso",
    latitude: 5.335,
    longitude: 37.428,
    contributorName: "Terrace Keepers Collective",
    status: "healthy",
    events: [
      {
        observedOn: "2025-04-08",
        condition: "planted",
        note: "Planted on a terrace edge during the belg rains.",
        recordedBy: "Konso terrace monitor",
      },
      {
        observedOn: "2025-07-02",
        condition: "establishing",
        note: "Rooted; new leaves after the rains eased.",
        recordedBy: "Konso terrace monitor",
      },
      {
        observedOn: "2025-11-18",
        condition: "healthy",
        note: "About 1.8 m tall; the fast growth typical of moringa.",
        recordedBy: "Konso terrace monitor",
      },
      {
        observedOn: "2026-08-30",
        condition: "healthy",
        note: "About 2.6 m tall; leaves harvested sparingly by the household.",
        recordedBy: "Konso terrace monitor",
      },
    ],
  },
  {
    publicId: "EGX-T-M2KT6D",
    projectSlug: "konso-terrace-moringa-belt",
    species: "Moringa stenopetala",
    commonName: "African moringa",
    plantedOn: "2025-04-08",
    region: "South Ethiopia",
    locality: "Terrace edge near Karat-Konso",
    latitude: 5.328,
    longitude: 37.435,
    contributorName: "Terrace Keepers Collective",
    status: "lost",
    events: [
      {
        observedOn: "2025-04-08",
        condition: "planted",
        note: "Planted on a terrace edge during the belg rains.",
        recordedBy: "Konso terrace monitor",
      },
      {
        observedOn: "2025-07-02",
        condition: "establishing",
        note: "Rooted, but growth slower than neighbouring trees.",
        recordedBy: "Konso terrace monitor",
      },
      {
        observedOn: "2025-10-15",
        condition: "needs_attention",
        note: "Termite damage at the stem base; a protective collar was added.",
        recordedBy: "Konso terrace monitor",
      },
      {
        observedOn: "2026-01-20",
        condition: "lost",
        note: "Did not recover from termite damage and is recorded as lost. The spot is earmarked for replanting.",
        recordedBy: "Konso terrace monitor",
      },
    ],
  },

  // Rift Valley Faidherbia Parkland (paused project)
  {
    publicId: "EGX-T-F8DH4P",
    projectSlug: "rift-valley-faidherbia-parkland",
    species: "Faidherbia albida",
    commonName: "Apple-ring acacia",
    plantedOn: "2024-07-20",
    region: "Oromia",
    locality: "Cropland edge near Batu",
    latitude: 7.927,
    longitude: 38.716,
    contributorName: "Batu Farmers' Field Group",
    status: "needs_attention",
    events: [
      {
        observedOn: "2024-07-20",
        condition: "planted",
        note: "Planted at a field boundary with a thorn-branch guard.",
        recordedBy: "Batu field group monitor",
      },
      {
        observedOn: "2024-11-05",
        condition: "establishing",
        note: "Putting out leaves in the dry season, as this species does.",
        recordedBy: "Batu field group monitor",
      },
      {
        observedOn: "2025-08-12",
        condition: "healthy",
        note: "About 1.2 m tall; leaf drop during the rains is expected.",
        recordedBy: "Batu field group monitor",
      },
      {
        observedOn: "2026-03-02",
        condition: "needs_attention",
        note: "Livestock browsing after the guard collapsed; guard repair requested. Checks are less frequent while the project is paused.",
        recordedBy: "Batu field group monitor",
      },
    ],
  },

  // Dire Dawa Schoolyard Greening (completed project)
  {
    publicId: "EGX-T-T3RX9V",
    projectSlug: "dire-dawa-schoolyard-greening",
    species: "Vachellia tortilis",
    commonName: "Umbrella thorn",
    plantedOn: "2023-07-15",
    region: "Dire Dawa",
    locality: "School compound, eastern Dire Dawa",
    latitude: 9.592,
    longitude: 41.868,
    contributorName: "Grade 6 Eco Club",
    status: "healthy",
    events: [
      {
        observedOn: "2023-07-15",
        condition: "planted",
        note: "Planted near the playground, with a watering basin.",
        recordedBy: "Dire Dawa eco club monitor",
      },
      {
        observedOn: "2023-11-20",
        condition: "establishing",
        note: "Watered weekly by students; new shoots appearing.",
        recordedBy: "Dire Dawa eco club monitor",
      },
      {
        observedOn: "2024-07-18",
        condition: "healthy",
        note: "About 1.3 m tall; crown starting to spread.",
        recordedBy: "Dire Dawa eco club monitor",
      },
      {
        observedOn: "2025-06-20",
        condition: "healthy",
        note: "Handed over to the eco club for ongoing care.",
        recordedBy: "Dire Dawa eco club monitor",
      },
    ],
  },
  {
    publicId: "EGX-T-B7AN5S",
    projectSlug: "dire-dawa-schoolyard-greening",
    species: "Balanites aegyptiaca",
    commonName: "Desert date",
    plantedOn: "2023-07-15",
    region: "Dire Dawa",
    locality: "School compound, eastern Dire Dawa",
    latitude: 9.588,
    longitude: 41.872,
    contributorName: "Grade 6 Eco Club",
    status: "healthy",
    events: [
      {
        observedOn: "2023-07-15",
        condition: "planted",
        note: "Planted along the compound wall.",
        recordedBy: "Dire Dawa eco club monitor",
      },
      {
        observedOn: "2024-02-12",
        condition: "establishing",
        note: "Slow growth through the dry season, but stable.",
        recordedBy: "Dire Dawa eco club monitor",
      },
      {
        observedOn: "2024-08-22",
        condition: "healthy",
        note: "About 1 m tall; thorny shoots well developed.",
        recordedBy: "Dire Dawa eco club monitor",
      },
      {
        observedOn: "2025-06-20",
        condition: "healthy",
        note: "Handed over to the eco club for ongoing care.",
        recordedBy: "Dire Dawa eco club monitor",
      },
    ],
  },
];

export const SEED_STATUS_CHANGES: SeedStatusChange[] = [
  {
    record: { type: "project", slug: "dire-dawa-schoolyard-greening" },
    fromStatus: "in_progress",
    toStatus: "completed",
    changedOn: "2025-06-30",
    note: "Planting and two years of care complete; trees handed over to the school eco club.",
  },
  {
    record: { type: "project", slug: "hawassa-lakeside-climate-classroom" },
    fromStatus: "in_progress",
    toStatus: "completed",
    changedOn: "2025-11-30",
    note: "Final session of the 2025 programme held.",
  },
  {
    record: { type: "project", slug: "rift-valley-faidherbia-parkland" },
    fromStatus: "in_progress",
    toStatus: "paused",
    changedOn: "2026-02-10",
    note: "New planting deferred to the next main rains after a dry belg season.",
  },
  {
    record: { type: "tree", publicId: "EGX-T-M2KT6D" },
    fromStatus: "needs_attention",
    toStatus: "lost",
    changedOn: "2026-01-20",
    note: "Did not recover from termite damage.",
  },
  {
    record: { type: "tree", publicId: "EGX-T-H4G9WX" },
    fromStatus: "healthy",
    toStatus: "needs_attention",
    changedOn: "2026-02-18",
    note: "Leaf scorch after an extended dry spell.",
  },
  {
    record: { type: "tree", publicId: "EGX-T-F8DH4P" },
    fromStatus: "healthy",
    toStatus: "needs_attention",
    changedOn: "2026-03-02",
    note: "Browsing damage after the tree guard collapsed.",
  },
];

/** The tree used for the QR demo walkthrough. */
export const FEATURED_TREE_PUBLIC_ID = "EGX-T-W4NZ2A";

/** Seed data is valid as of this date; the coherence tests check events against it. */
export const SEED_REFERENCE_DATE = "2026-12-09";
