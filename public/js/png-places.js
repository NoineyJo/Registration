// Cities and towns of Papua New Guinea with their district and province, for
// the address dropdowns. Districts are the open electorates in force since the
// 2022 redistricting (e.g. Kairuku-Hiri split into Kairuku and Hiri-Koiari,
// Middle Fly into Middle Fly and Delta Fly, Bulolo into Bulolo and Wau-Waria).
// IRC should review this list; to add a town, add one line below.
// A town in more than one district lists them all: the taxpayer picks one.

export const PNG = 'Papua New Guinea';

export const TOWNS = [
  // [town, district (or list of districts), province]
  ['Port Moresby', ['Moresby North-East', 'Moresby North-West', 'Moresby South'], 'National Capital District'],
  // Central
  ['Bereina', 'Kairuku', 'Central'], ['Sogeri', 'Hiri-Koiari', 'Central'], ['Kwikila', 'Rigo', 'Central'],
  ['Kupiano', 'Abau', 'Central'], ['Tapini', 'Goilala', 'Central'],
  // Gulf
  ['Kerema', 'Kerema', 'Gulf'], ['Malalaua', 'Kerema', 'Gulf'], ['Kikori', 'Kikori', 'Gulf'],
  ['Ihu', 'Kikori', 'Gulf'], ['Baimuru', 'Kikori', 'Gulf'],
  // Western
  ['Daru', 'South Fly', 'Western'], ['Kiunga', 'North Fly', 'Western'], ['Tabubil', 'North Fly', 'Western'],
  ['Ningerum', 'North Fly', 'Western'], ['Balimo', 'Middle Fly', 'Western'],
  // Milne Bay
  ['Alotau', 'Alotau', 'Milne Bay'], ['Samarai', 'Samarai-Murua', 'Milne Bay'], ['Bwagaoia (Misima)', 'Samarai-Murua', 'Milne Bay'],
  ['Losuia', 'Kiriwina-Goodenough', 'Milne Bay'], ["Esa'ala", "Esa'ala", 'Milne Bay'],
  // Northern (Oro)
  ['Popondetta', 'Popondetta', 'Northern (Oro)'], ['Kokoda', 'Sohe', 'Northern (Oro)'], ['Tufi', 'Ijivitari', 'Northern (Oro)'],
  // Southern Highlands
  ['Mendi', 'Mendi-Munhiu', 'Southern Highlands'], ['Ialibu', 'Ialibu-Pangia', 'Southern Highlands'],
  ['Pangia', 'Ialibu-Pangia', 'Southern Highlands'], ['Kagua', 'Kagua-Erave', 'Southern Highlands'],
  ['Erave', 'Kagua-Erave', 'Southern Highlands'], ['Nipa', 'Nipa-Kutubu', 'Southern Highlands'],
  ['Moro (Lake Kutubu)', 'Nipa-Kutubu', 'Southern Highlands'], ['Imbonggu', 'Imbonggu', 'Southern Highlands'],
  // Hela
  ['Tari', 'Tari-Pori', 'Hela'], ['Koroba', 'Koroba-Kopiago', 'Hela'], ['Komo', 'Komo-Hulia', 'Hela'],
  ['Margarima', 'Margarima', 'Hela'],
  // Enga
  ['Wabag', 'Wabag', 'Enga'], ['Wapenamanda', 'Wapenamanda', 'Enga'], ['Laiagam', 'Lagaip', 'Enga'],
  ['Porgera', 'Porgera-Paiela', 'Enga'], ['Kandep', 'Kandep', 'Enga'], ['Kompiam', 'Kompiam-Ambum', 'Enga'],
  // Western Highlands
  ['Mount Hagen', 'Hagen Central', 'Western Highlands'], ['Tambul', 'Tambul-Nebilyer', 'Western Highlands'],
  ['Baiyer', 'Mul-Baiyer', 'Western Highlands'],
  // Jiwaka
  ['Banz', 'North Wahgi', 'Jiwaka'], ['Minj', 'Anglimp-South Wahgi', 'Jiwaka'], ['Tabibuga', 'Jimi', 'Jiwaka'],
  // Chimbu (Simbu)
  ['Kundiawa', 'Kundiawa-Gembogl', 'Chimbu (Simbu)'], ['Gembogl', 'Kundiawa-Gembogl', 'Chimbu (Simbu)'],
  ['Kerowagi', 'Kerowagi', 'Chimbu (Simbu)'], ['Gumine', 'Gumine', 'Chimbu (Simbu)'], ['Chuave', 'Chuave', 'Chimbu (Simbu)'],
  ['Karimui', 'Karimui-Nomane', 'Chimbu (Simbu)'],
  // Eastern Highlands
  ['Goroka', 'Goroka', 'Eastern Highlands'], ['Kainantu', 'Kainantu', 'Eastern Highlands'],
  ['Henganofi', 'Henganofi', 'Eastern Highlands'], ['Okapa', 'Okapa', 'Eastern Highlands'], ['Lufa', 'Lufa', 'Eastern Highlands'],
  ['Asaro', 'Daulo', 'Eastern Highlands'], ['Obura', 'Obura-Wonenara', 'Eastern Highlands'],
  // Morobe
  ['Lae', 'Lae', 'Morobe'], ['Nadzab', 'Huon Gulf', 'Morobe'], ['Salamaua', 'Huon Gulf', 'Morobe'],
  ['Bulolo', 'Bulolo', 'Morobe'], ['Mumeng', 'Bulolo', 'Morobe'], ['Wau', 'Wau-Waria', 'Morobe'],
  ['Garaina', 'Wau-Waria', 'Morobe'], ['Finschhafen', 'Finschhafen', 'Morobe'], ['Kaiapit', 'Markham', 'Morobe'],
  ['Menyamya', 'Menyamya', 'Morobe'], ['Kabwum', 'Kabwum', 'Morobe'], ['Wasu', 'Tewae-Siassi', 'Morobe'],
  // Madang
  ['Madang', 'Madang', 'Madang'], ['Bogia', 'Bogia', 'Madang'], ['Karkar', 'Sumkar', 'Madang'],
  ['Saidor', 'Rai Coast', 'Madang'], ['Walium', 'Usino-Bundi', 'Madang'], ['Usino', 'Usino-Bundi', 'Madang'],
  ['Simbai', 'Middle Ramu', 'Madang'],
  // East Sepik
  ['Wewak', 'Wewak', 'East Sepik'], ['Maprik', 'Maprik', 'East Sepik'], ['Angoram', 'Angoram', 'East Sepik'],
  ['Ambunti', 'Ambunti-Dreikikier', 'East Sepik'], ['Dreikikier', 'Ambunti-Dreikikier', 'East Sepik'],
  ['Yangoru', 'Yangoru-Saussia', 'East Sepik'], ['Gawi (Wosera)', 'Wosera-Gawi', 'East Sepik'],
  // West Sepik (Sandaun)
  ['Vanimo', 'Vanimo-Green River', 'West Sepik (Sandaun)'], ['Green River', 'Vanimo-Green River', 'West Sepik (Sandaun)'],
  ['Aitape', 'Aitape-Lumi', 'West Sepik (Sandaun)'], ['Lumi', 'Aitape-Lumi', 'West Sepik (Sandaun)'],
  ['Telefomin', 'Telefomin', 'West Sepik (Sandaun)'], ['Nuku', 'Nuku', 'West Sepik (Sandaun)'],
  // Manus
  ['Lorengau', 'Manus', 'Manus'], ['Lombrum', 'Manus', 'Manus'], ['Momote', 'Manus', 'Manus'],
  // New Ireland
  ['Kavieng', 'Kavieng', 'New Ireland'], ['Namatanai', 'Namatanai', 'New Ireland'], ['Lihir (Londolovit)', 'Namatanai', 'New Ireland'],
  // East New Britain
  ['Kokopo', 'Kokopo', 'East New Britain'], ['Rabaul', 'Rabaul', 'East New Britain'],
  ['Kerevat', 'Gazelle', 'East New Britain'], ['Pomio', 'Pomio', 'East New Britain'],
  // West New Britain
  ['Kimbe', 'Talasea', 'West New Britain'], ['Hoskins', 'Talasea', 'West New Britain'], ['Talasea', 'Talasea', 'West New Britain'],
  ['Bialla', 'Nakanai', 'West New Britain'], ['Kandrian', 'Kandrian-Gloucester', 'West New Britain'],
  ['Cape Gloucester', 'Kandrian-Gloucester', 'West New Britain'],
  // Autonomous Region of Bougainville
  ['Buka', 'North Bougainville', 'Autonomous Region of Bougainville'],
  ['Arawa', 'Central Bougainville', 'Autonomous Region of Bougainville'],
  ['Panguna', 'Central Bougainville', 'Autonomous Region of Bougainville'],
  ['Buin', 'South Bougainville', 'Autonomous Region of Bougainville'],
];

export const OTHER_TOWN = '__other';

export const PROVINCES = [...new Set(TOWNS.map((t) => t[2]))].sort();

// { district: [..], province, country } for a listed town, or null.
export function placeOf(town) {
  const t = TOWNS.find((x) => x[0] === town);
  if (!t) return null;
  return { districts: Array.isArray(t[1]) ? t[1] : [t[1]], province: t[2], country: PNG };
}

// Towns grouped by province, for an <optgroup> dropdown.
export function townsByProvince() {
  const groups = {};
  for (const [town, , prov] of TOWNS) (groups[prov] ||= []).push(town);
  for (const k of Object.keys(groups)) groups[k].sort();
  return Object.keys(groups).sort().map((p) => [p, groups[p]]);
}
