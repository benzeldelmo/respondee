// Philippine cities (all 149, PSGC names) plus every Batangas municipality (BatStateU launch area).
// Anyone else picks "Other municipality" and chooses a province.
// Shape: region -> province -> [city or municipality]
const DATA = {
  NCR: { 'Metro Manila': ['Caloocan', 'Las Piñas', 'Makati', 'Malabon', 'Mandaluyong', 'Manila', 'Marikina', 'Muntinlupa', 'Navotas', 'Parañaque', 'Pasay', 'Pasig', 'Quezon City', 'San Juan', 'Taguig', 'Valenzuela'] },
  CAR: { Benguet: ['Baguio'], Kalinga: ['Tabuk'] },
  'Ilocos Region': { 'Ilocos Norte': ['Batac', 'Laoag'], 'Ilocos Sur': ['Candon', 'Vigan'], 'La Union': ['San Fernando'], Pangasinan: ['Alaminos', 'Dagupan', 'San Carlos', 'Urdaneta'] },
  'Cagayan Valley': { Cagayan: ['Tuguegarao'], Isabela: ['Cauayan', 'Ilagan', 'Santiago'] },
  'Central Luzon': {
    Bataan: ['Balanga'], Bulacan: ['Baliwag', 'Malolos', 'Meycauayan', 'San Jose del Monte'],
    'Nueva Ecija': ['Cabanatuan', 'Gapan', 'Muñoz', 'Palayan', 'San Jose'], Pampanga: ['Angeles', 'Mabalacat', 'San Fernando'],
    Tarlac: ['Tarlac City'], Zambales: ['Olongapo'],
  },
  CALABARZON: {
    Batangas: [
      'Batangas City', 'Calaca', 'Lipa', 'Santo Tomas', 'Tanauan',
      'Agoncillo', 'Alitagtag', 'Balayan', 'Balete', 'Bauan', 'Calatagan', 'Cuenca', 'Ibaan', 'Laurel', 'Lemery', 'Lian', 'Lobo',
      'Mabini', 'Malvar', 'Mataasnakahoy', 'Nasugbu', 'Padre Garcia', 'Rosario', 'San Jose', 'San Juan', 'San Luis', 'San Nicolas',
      'San Pascual', 'Santa Teresita', 'Taal', 'Talisay', 'Taysan', 'Tingloy', 'Tuy',
    ],
    Cavite: ['Bacoor', 'Carmona', 'Cavite City', 'Dasmariñas', 'General Trias', 'Imus', 'Tagaytay', 'Trece Martires'],
    Laguna: ['Biñan', 'Cabuyao', 'Calamba', 'San Pablo', 'San Pedro', 'Santa Rosa'],
    Quezon: ['Lucena', 'Tayabas'], Rizal: ['Antipolo'],
  },
  MIMAROPA: { 'Oriental Mindoro': ['Calapan'], Palawan: ['Puerto Princesa'] },
  'Bicol Region': { Albay: ['Legazpi', 'Ligao', 'Tabaco'], 'Camarines Sur': ['Iriga', 'Naga'], Masbate: ['Masbate City'], Sorsogon: ['Sorsogon City'] },
  'Western Visayas': { Capiz: ['Roxas'], Iloilo: ['Iloilo City', 'Passi'] },
  'Negros Island Region': {
    'Negros Occidental': ['Bacolod', 'Bago', 'Cadiz', 'Escalante', 'Himamaylan', 'Kabankalan', 'La Carlota', 'Sagay', 'San Carlos', 'Silay', 'Sipalay', 'Talisay', 'Victorias'],
    'Negros Oriental': ['Bais', 'Bayawan', 'Canlaon', 'Dumaguete', 'Guihulngan', 'Tanjay'],
  },
  'Central Visayas': { Bohol: ['Tagbilaran'], Cebu: ['Bogo', 'Carcar', 'Cebu City', 'Danao', 'Lapu-Lapu', 'Mandaue', 'Naga', 'Talisay', 'Toledo'] },
  'Eastern Visayas': { 'Eastern Samar': ['Borongan'], Leyte: ['Baybay', 'Ormoc', 'Tacloban'], 'Southern Leyte': ['Maasin'], Samar: ['Calbayog', 'Catbalogan'] },
  'Zamboanga Peninsula': { 'Zamboanga del Norte': ['Dapitan', 'Dipolog'], 'Zamboanga del Sur': ['Pagadian', 'Zamboanga City'], Basilan: ['Isabela City'] },
  'Northern Mindanao': { Bukidnon: ['Malaybalay', 'Valencia'], 'Lanao del Norte': ['Iligan'], 'Misamis Occidental': ['Oroquieta', 'Ozamiz', 'Tangub'], 'Misamis Oriental': ['Cagayan de Oro', 'El Salvador', 'Gingoog'] },
  'Davao Region': { 'Davao del Norte': ['Panabo', 'Samal', 'Tagum'], 'Davao del Sur': ['Davao City', 'Digos'], 'Davao Oriental': ['Mati'] },
  SOCCSKSARGEN: { Cotabato: ['Kidapawan'], 'South Cotabato': ['General Santos', 'Koronadal'], 'Sultan Kudarat': ['Tacurong'] },
  Caraga: { 'Agusan del Norte': ['Butuan', 'Cabadbaran'], 'Agusan del Sur': ['Bayugan'], 'Surigao del Norte': ['Surigao City'], 'Surigao del Sur': ['Bislig', 'Tandag'] },
  BARMM: { Basilan: ['Lamitan'], 'Lanao del Sur': ['Marawi'], 'Maguindanao del Norte': ['Cotabato City'] },
}

// Provinces with no listed city, so "Other municipality" can still name them.
const MORE_PROVINCES = {
  CAR: ['Abra', 'Apayao', 'Ifugao', 'Mountain Province'],
  'Cagayan Valley': ['Batanes', 'Nueva Vizcaya', 'Quirino'],
  'Central Luzon': ['Aurora'],
  MIMAROPA: ['Marinduque', 'Occidental Mindoro', 'Romblon'],
  'Bicol Region': ['Camarines Norte', 'Catanduanes'],
  'Western Visayas': ['Aklan', 'Antique', 'Guimaras'],
  'Negros Island Region': ['Siquijor'],
  'Eastern Visayas': ['Biliran', 'Northern Samar'],
  'Zamboanga Peninsula': ['Zamboanga Sibugay'],
  'Northern Mindanao': ['Camiguin'],
  'Davao Region': ['Davao de Oro', 'Davao Occidental'],
  SOCCSKSARGEN: ['Sarangani'],
  Caraga: ['Dinagat Islands'],
  BARMM: ['Maguindanao del Sur', 'Sulu', 'Tawi-Tawi'],
}

export const PLACES = Object.entries(DATA).flatMap(([region, provinces]) =>
  Object.entries(provinces).flatMap(([province, names]) =>
    names.map((city) => ({ city, province, region, label: `${city}, ${province}` }))),
)

export const PROVINCES = [
  ...Object.entries(DATA).flatMap(([region, provinces]) => Object.keys(provinces).map((province) => ({ province, region }))),
  ...Object.entries(MORE_PROVINCES).flatMap(([region, list]) => list.map((province) => ({ province, region }))),
].filter((p, i, all) => all.findIndex((q) => q.province === p.province) === i)
  .sort((a, b) => a.province.localeCompare(b.province))

export const OTHER_PLACE = 'Other municipality'
