// PNG Standard Industrial Classification (PNGSIC-2000), Part II "Detailed
// structure by divisions, groups and classes" (pages 12–34), with the codes
// updated in Appendix II (8532 → 8539; 5237 added) and obvious typing errors
// corrected (e.g. "Saw-milling and planning" → "planing", "Agora-chemical" →
// "agro-chemical", "Inter mediation" → "intermediation").
//
// Levels:  A  major division (letter)  →  01 division  →  011 group  →  0111 class
// Taxpayers choose the letter, then the 3-digit group, then the 4-digit class.

const SOURCE = `
A AGRICULTURE, HUNTING AND FORESTRY
01 Agriculture, hunting and related service activities
011 Growing of cereals
0111 Cultivation of rice
0119 Cultivation of other grain crops n.e.c.
012 Growing of vegetables, horticultural specialities and nursery products
0121 Cultivation of vegetables
0122 Cultivation of flowers and landscape gardening
0129 Cultivation of nursery products
013 Growing of fruits, nuts, beverages and spice crops
0131 Cultivation of coconuts
0132 Cultivation of coconuts and cocoa (combined)
0133 Cultivation of cocoa
0134 Cultivation of coffee
0135 Cultivation of tea
0136 Cultivation of spices (chillies, cardamom, pepper and ginger)
0137 Cultivation of betel nut
0139 Cultivation of other fruits, beverages, nuts and spices n.e.c.
014 Other crops
0141 Cultivation of tobacco
0142 Cultivation of rubber tree
0143 Cultivation of oil palm
0144 Cultivation of peanuts
0145 Cultivation of pyrethrum
0146 Cultivation of sugar cane
0149 Cultivation of other crops n.e.c.
015 Farming of animals
0151 Cattle raising for beef and dairy products
0152 Pig raising
0153 Poultry farming (for eggs and meat)
0154 Bee keeping
0155 Crocodile farming
0156 Silk farming
0159 Other animal farming n.e.c.
016 Mixed farming, growing of crops combined with animal farming
0160 Mixed farming, growing of crops combined with animal farming
017 Agricultural services
0170 Agricultural services
018 Hunting, trapping and game propagation
0180 Hunting, trapping and game propagation
019 Subsistence activities
0190 Subsistence activities
02 Forestry, logging and related service activities
021 Forestry
0211 Planting and conservation of forests
0212 Services to forestry
0213 Gathering of minor forest products
022 Logging
0221 Logging
0222 Services to logging
B FISHING
05 Aquatic
051 Fishing
0511 Fishing for tuna
0512 Fishing for barramundi
0513 Fishing for crustaceans (prawns, lobsters, crayfish, etc.)
0519 Other fishing n.e.c.
052 Other aquatic products gathering
0521 Collection of shellfish
0522 Collection of sea corals
0523 Collection of sea and fresh water shells
0524 Catching of reptiles (e.g. turtles and crocodiles)
0525 Collection of sea urchins (e.g. sea cucumber) and other echinoderms
0529 Other aquatic products n.e.c.
053 Farming of sea and fresh water species
0531 Fish farming (both fresh and salt water species)
0532 Farming of crocodiles and other reptiles
0539 Farming of other aquatic life n.e.c.
C MINING AND QUARRYING
10 Mining of coal
101 Mining of coal
1010 Mining of coal
11 Extraction of crude petroleum and natural gas, and related services
111 Extraction of crude petroleum and natural gas
1110 Extraction of crude petroleum and natural gas
112 Services and activities related to oil and gas extraction
1120 Services and activities related to oil and gas extraction
12 Mining of uranium and thorium ores
120 Mining of uranium and thorium ores
1200 Mining of uranium and thorium ores
13 Mining of metals
131 Mining of iron ores
1310 Mining of iron ores
132 Mining of non-ferrous ores
1321 Mining of copper ores
1322 Mining of gold ores
1323 Mining of other non-ferrous metal ores, including lead, aluminium, chrome, nickel, zinc, silver, etc.
14 Other mining and quarrying
141 Quarrying of stone, sand and clay
1410 Quarrying of stone, sand and clay
142 Mining and quarrying n.e.c.
1421 Mining of chemical and fertilizer minerals
1422 Extraction of salt
1429 Mining and quarrying not elsewhere classified
D MANUFACTURING
15 Manufacture of food products and beverages
151 Production, processing and preservation of meat, fish, fruits, vegetables, oils and fats
1511 Production, processing and preserving of meat products
1512 Processing and preserving of fish and fish products
1513 Processing and preserving of fruit and vegetables
1514 Manufacture of vegetable and animal oils and fats
152 Manufacture of dairy products
1520 Manufacture of dairy products
153 Manufacture of grain mill products, starches and starch products, and prepared animal feeds
1531 Manufacture of grain mill products
1532 Manufacture of starches and starch products
1533 Manufacture of prepared animal feeds
154 Manufacture of other food products
1541 Manufacture of bakery products
1542 Manufacture of sugar
1543 Manufacture of cocoa, chocolate and sugar confectionery
1544 Manufacture of macaroni, noodles and similar pasta products
1545 Manufacture of sago
1549 Manufacture of other food products n.e.c.
155 Manufacture of beverages
1551 Distilling, rectifying and blending of spirits; ethyl alcohol production from fermented materials
1552 Manufacture of wines
1553 Manufacture of beer, other malt liquors and malt
1554 Manufacture of soft drinks and production of mineral water
16 Manufacture of tobacco products
160 Manufacture of tobacco products
1601 Manufacture of tobacco products such as cigarettes, cigars, pipe tobacco, chewing tobacco or snuff
17 Manufacture of textiles
171 Spinning, weaving and finishing of textile fibres
1711 Preparation and spinning of textile fibres; weaving of textiles
1712 Cutting and sizing of materials, sewing, screen printing and embroidery
172 Manufacture of other textiles
1721 Manufacture of made-up textile articles, except apparel
1722 Manufacture of carpets and rugs
1723 Manufacture of cordage, rope, twine and netting
1729 Manufacture of other textiles n.e.c.
173 Manufacture of knitted and crocheted fabrics and articles
1730 Manufacture of knitted and crocheted fabrics and articles
18 Manufacture of wearing apparel; dressing and dyeing of fur
181 Manufacture of wearing apparel, except fur apparel
1810 Manufacture of wearing apparel, except fur apparel
182 Dressing and dyeing of fur; manufacture of articles of fur
1820 Dressing and dyeing of fur; manufacture of articles of fur
19 Tanning and dressing of leather; manufacture of luggage, handbags, saddlery, harness and footwear
191 Tanning and dressing of leather; manufacture of luggage, handbags, saddlery and harness
1911 Tanning and dressing of leather
1912 Manufacture of luggage, handbags and the like, saddlery and harness
192 Manufacture of footwear
1920 Manufacture of footwear
20 Manufacture of wood and of products of wood and cork, except furniture; articles of straw and plaiting materials
201 Saw-milling and planing of wood
2010 Saw-milling and planing of wood
202 Manufacture of products of wood, cork, straw and plaiting materials
2021 Manufacture of veneer sheets, plywood, laminboard, particle board and other panels and boards
2022 Manufacture of products of wood for carpentry and joinery
2023 Manufacture of wooden and cane containers
2024 Manufacture of wooden carvings and other wooden and cane artifacts
2029 Manufacture of articles of cork, straw, cane and other plaiting materials
21 Manufacture of paper and paper products
210 Manufacture of paper and paper products
2101 Manufacture of pulp, paper and paperboard
2102 Manufacture of corrugated paper and paperboard and of containers of paper and paperboard
2109 Manufacture of other articles of paper and paperboard
22 Publishing, printing and reproduction of recorded media
221 Publishing
2211 Publishing of books, brochures and instruction books
2212 Publishing of newspapers, journals and periodicals
2213 Publishing of recorded media
2219 Other publishing
222 Printing and service activities related to printing
2221 Printing
2222 Service activities related to printing
223 Reproduction of recorded media
2230 Reproduction of recorded media
23 Manufacture of coke, refined petroleum products and nuclear fuel
231 Manufacture of coke oven products
2310 Manufacture of coke oven products
232 Manufacture of refined petroleum products
2320 Manufacture of refined petroleum products
233 Processing of nuclear fuel
2330 Processing of nuclear fuel
24 Manufacture of chemicals and chemical products
241 Manufacture of basic chemicals
2411 Manufacture of basic chemicals, except fertilizers and nitrogen compounds
2412 Manufacture of fertilizers and nitrogen compounds
2413 Manufacture of plastics in primary forms and of synthetic rubber
242 Manufacture of other chemical products
2421 Manufacture of pesticides and other agro-chemical products
2422 Manufacture of paints, varnishes and similar coatings, printing inks and mastics
2423 Manufacture of pharmaceuticals, medicinal chemicals and botanical products
2424 Manufacture of soap and detergents, cleaning and polishing preparations, and perfumes
2429 Manufacture of other chemical products n.e.c.
243 Manufacture of man-made fibres
2430 Manufacture of man-made fibres
25 Manufacture of rubber and plastics
251 Manufacture of rubber products
2511 Manufacture of rubber tyres and tubes; retreading and rebuilding of rubber tyres
2519 Manufacture of other rubber products
252 Manufacture of plastic products
2520 Manufacture of plastic products
26 Manufacture of other non-metallic mineral products
261 Manufacture of glass and glass products
2610 Manufacture of glass and glass products
269 Manufacture of non-metallic mineral products n.e.c.
2691 Manufacture of non-structural, non-refractory ceramic ware
2692 Manufacture of refractory ceramic products
2693 Manufacture of structural non-refractory clay and ceramic products
2694 Manufacture of cement, lime and plaster
2695 Manufacture of articles of concrete, cement and plaster
2696 Cutting, shaping and finishing of stone
2699 Manufacture of other non-metallic mineral products n.e.c.
27 Manufacture of basic metals
271 Manufacture of basic iron and steel
2710 Manufacture of basic iron and steel
272 Manufacture of basic precious and non-ferrous metals
2720 Manufacture of basic precious and non-ferrous metals
273 Casting of metals
2731 Casting of iron and steel
2732 Casting of non-ferrous metals
28 Manufacture of fabricated metal products, except machinery and equipment
281 Manufacture of structural metal products, tanks, reservoirs and steam generators
2811 Manufacture of structural metal products
2812 Manufacture of tanks, reservoirs and containers of metal
2813 Manufacture of steam generators, except central heating hot water boilers
289 Manufacture of other fabricated metal products; metal working service activities
2891 Forging, pressing, stamping and roll-forming of metal; powder metallurgy
2892 Treatment and coating of metals; general mechanical engineering on a fee or contract basis
2893 Manufacture of cutlery, hand tools and general hardware
2899 Manufacture of other fabricated metal products n.e.c.
29 Manufacture of machinery and equipment n.e.c.
291 Manufacture of general purpose machinery
2911 Manufacture of engines and turbines, except aircraft, vehicle and cycle engines
2912 Manufacture of pumps, compressors, taps and valves
2913 Manufacture of bearings, gears, gearing and driving elements
2914 Manufacture of ovens, furnaces and furnace burners
2915 Manufacture of lifting and handling equipment
2919 Manufacture of other general purpose machinery
292 Manufacture of special purpose machinery
2921 Manufacture of agricultural and forestry machinery
2922 Manufacture of machine tools
2923 Manufacture of machinery for metallurgy
2924 Manufacture of machinery for mining, quarrying and construction
2925 Manufacture of machinery for food, beverage and tobacco processing
2926 Manufacture of machinery for textile, apparel and leather production
2927 Manufacture of weapons and ammunition
2929 Manufacture of other special purpose machinery
293 Manufacture of domestic appliances n.e.c.
2930 Manufacture of domestic appliances n.e.c.
30 Manufacture of office, accounting and computing machinery
300 Manufacture of office, accounting and computing machinery
3000 Manufacture of office, accounting and computing machinery
31 Manufacture of electrical machinery and apparatus n.e.c.
311 Manufacture of electric motors, generators and transformers
3110 Manufacture of electric motors, generators and transformers
312 Manufacture of electricity distribution and control apparatus
3120 Manufacture of electricity distribution and control apparatus
313 Manufacture of insulated wire and cable
3130 Manufacture of insulated wire and cable
314 Manufacture of accumulators, primary cells and primary batteries
3140 Manufacture of accumulators, primary cells and primary batteries
315 Manufacture of electric lamps and lighting equipment
3150 Manufacture of electric lamps and lighting equipment
319 Manufacture of other electrical equipment n.e.c.
3190 Manufacture of other electrical equipment n.e.c.
32 Manufacture of radio, television and communication equipment and apparatus
321 Manufacture of electronic valves, tubes and other electronic components
3210 Manufacture of electronic valves, tubes and other electronic components
322 Manufacture of television and radio transmitters and apparatus for telephone and telegraph lines
3220 Manufacture of television and radio transmitters and apparatus for telephone and telegraph lines
323 Manufacture of television and radio receivers, sound or video recording or reproducing apparatus and associated goods
3230 Manufacture of television and radio receivers, sound or video recording or reproducing apparatus and associated goods
33 Manufacture of medical, precision and optical instruments, watches and clocks
331 Manufacture of medical appliances and instruments for measuring, checking, testing, navigating and other purposes, except optical instruments
3311 Manufacture of medical and surgical equipment and orthopaedic appliances
3312 Manufacture of instruments for measuring, checking, testing, navigating and other purposes, except industrial process control equipment
3313 Manufacture of industrial process control equipment
332 Manufacture of optical instruments and photographic equipment
3320 Manufacture of optical instruments and photographic equipment
333 Manufacture of watches and clocks
3330 Manufacture of watches and clocks
34 Manufacture of motor vehicles, trailers and semi-trailers
341 Manufacture of motor vehicles
3410 Manufacture of motor vehicles
342 Manufacture of bodies (coachwork) for motor vehicles; manufacture of trailers
3420 Manufacture of bodies (coachwork) for motor vehicles; manufacture of trailers
343 Manufacture of parts and accessories for motor vehicles and their engines
3430 Manufacture of parts and accessories for motor vehicles and their engines
35 Manufacture of other transport equipment
351 Building and repairing of ships and boats
3511 Building and repairing of ships
3512 Building and repairing of pleasure and sporting boats
352 Manufacture of tramway locomotives and rolling stock
3520 Manufacture of tramway locomotives and rolling stock
359 Manufacture of transport equipment n.e.c.
3591 Manufacture of motorcycles
3592 Manufacture of bicycles and invalid carriages
3599 Manufacture of other transport equipment n.e.c.
36 Manufacture of furniture; manufacturing n.e.c.
361 Manufacture of furniture
3610 Manufacture of furniture
369 Manufacturing n.e.c.
3691 Manufacture of jewellery and related articles
3692 Manufacture of musical instruments
3693 Manufacture of sports goods
3694 Manufacture of games and toys
3699 Other manufacturing n.e.c.
37 Recycling
371 Recycling of metal waste and scrap
3710 Recycling of metal waste and scrap
372 Recycling of non-metal waste and scrap
3720 Recycling of non-metal waste and scrap
E ELECTRICITY, GAS AND WATER SUPPLY
40 Electricity, gas, steam and hot water supply
401 Production, collection and distribution of electricity
4010 Production, collection and distribution of electricity
402 Manufacture of gas; distribution of gaseous fuels through mains
4020 Manufacture of gas; distribution of gaseous fuels through mains
403 Steam and hot water supply
4030 Steam and hot water supply
41 Collection, purification and distribution of water
410 Collection, purification and distribution of water
4100 Collection, purification and distribution of water
F CONSTRUCTION
45 Construction
451 Site preparation
4511 Site preparation other than that associated with mining
4512 Site preparation associated with mining sites
452 Building of complete constructions or parts thereof
4521 Special trade construction – concreting
4522 Special trade construction – structural steel erection
4523 Special trade construction – brick and block laying
4524 Special trade construction n.e.c.
4525 Complete building construction
453 Building installation
4531 Plumbing
4532 Installation of electrical wiring and lighting
4533 Installation of air conditioning, heating, lifts and escalators
4539 Other building installation activities n.e.c.
454 Building completion
4541 Finish carpentry
4542 Floor and wall tiling
4543 Painting
4549 Other building completion activities
455 Building maintenance
4550 Building maintenance
456 Renting of construction or demolition equipment with operator
4560 Renting of construction or demolition equipment with operator
457 Heavy construction
4571 Heavy construction of roads
4572 Heavy construction of dams
4573 Heavy construction of bridges
4574 Heavy construction of irrigation systems
4575 Heavy construction of sports facilities
4579 Other heavy construction n.e.c.
G WHOLESALE AND RETAIL TRADE, SALE AND REPAIR OF MOTOR VEHICLES, MOTOR CYCLES, PERSONAL AND HOUSEHOLD GOODS
50 Sale, maintenance and repair of motor vehicles and motorcycles; retail sale of automotive fuel
501 Sale of motor vehicles
5010 Sale of motor vehicles
502 Maintenance and repair of motor vehicles
5020 Maintenance and repair of motor vehicles
503 Sale of motor vehicle parts and accessories
5030 Sale of motor vehicle parts and accessories
504 Sale, maintenance and repair of motorcycles and related parts and accessories
5040 Sale, maintenance and repair of motorcycles and related parts and accessories
505 Retail sale of automotive fuel and lubricating and cooling products
5050 Retail sale of automotive fuel and lubricating and cooling products
51 Wholesale trade and commission trade, except of motor vehicles and motorcycles
511 Wholesale on a fee or contract basis
5110 Wholesale on a fee or contract basis
512 Wholesale of agricultural materials and animals
5121 Wholesale of agricultural raw materials and live animals
513 Wholesale of food, beverages, tobacco and betel nut
5131 Wholesale of food
5132 Wholesale of beverages
5133 Wholesale of tobacco
5134 Wholesale of betel nut
5139 Wholesale of other commodities n.e.c.
514 Wholesale of household goods
5141 Wholesale of textiles, clothing and footwear
5142 Wholesale of household appliances, articles and equipment
515 Wholesale of metals and chemicals
5151 Wholesale of solid, liquid and gaseous fuels and related products
5152 Wholesale of metals and metal ores
5153 Wholesale of construction materials, hardware, plumbing and heating equipment and supplies
5159 Wholesale of goods such as industrial chemicals, fertilizers, etc.
516 Wholesale of machinery, equipment and supplies
5160 Wholesale of machinery, equipment and supplies
519 Other wholesale n.e.c.
5190 Other wholesale n.e.c.
52 Retail trade, except of motor vehicles and motorcycles; repair of personal and household goods
521 Non-specialized retail trade in stores
5211 Retail sale in non-specialized stores – tobacco, beverages and food predominating
5212 Retail sale in non-specialized stores – mixed goods
522 Specialized retail trade in stores
5221 Sale of pharmaceutical and medical goods, cosmetic and toilet articles
5222 Sale of textiles, clothing, footwear and leather goods
5223 Sale of household appliances, articles and equipment
5224 Sale of hardware, paints and glass
5225 Sale of books, magazines, newspapers, stationery, etc.
5226 Sale of second-hand goods and clothing
5227 Sale of food, beverages and tobacco
5229 Other specialized retail trade n.e.c.
523 Retail trade not in stores
5231 Sale via mail order houses
5232 Sale via stalls and markets
5233 Sale of betel nut on road sides
5234 Sale of second-hand goods and clothing on road sides
5237 Sale of food (cooked and uncooked), beverages and tobacco at home, along road sides and at markets
5239 Sale of other goods and materials not in stores n.e.c.
H HOTELS AND RESTAURANTS
55 Hotels and restaurants
551 Hotels, camping sites and other provision of short-stay accommodation
5510 Hotels, camping sites and other provision of short-stay accommodation
552 Restaurants, bars and canteens
5521 Milk bars, lunch counters, take-away food outlets, kai bars
5522 Cafes and restaurants
5523 Taverns and bars
5524 Clubs licensed to sell alcohol
I TRANSPORT, STORAGE AND COMMUNICATIONS
60 Land transport; transport via pipelines
602 Transport via motor vehicles
6021 Scheduled PMV transport
6022 Non-scheduled PMV transport
6023 Freight transport by road
603 Transport via pipelines
6030 Transport via pipelines
61 Water transport
611 Sea and coastal water transport
6110 Sea and coastal water transport
612 Inland water transport
6120 Inland water transport
62 Air transport
621 Scheduled air transport
6210 Scheduled air transport
622 Non-scheduled air transport
6220 Non-scheduled air transport
63 Supporting and auxiliary transport activities; activities of travel agents
630 Supporting and auxiliary transport activities; activities of travel agents
6301 Cargo handling
6302 Storage and warehousing
6303 Other supporting transport activities
6304 Activities of travel agencies and tour operators; tourist assistance activities
6309 Activities of other transport agencies n.e.c.
64 Post and telecommunications
641 Post and courier activities
6411 National post activities
6412 Courier activities other than national post activities
642 Telecommunications
6420 Telecommunications
J FINANCIAL INTERMEDIATION
65 Financial intermediation, except insurance and pension funding
651 Monetary intermediation
6511 Central banking
6519 Other monetary intermediation
659 Other financial intermediation
6591 Financial leasing
6592 Other credit granting
6599 Other financial intermediation n.e.c.
66 Insurance and pension funding, except compulsory social security
660 Insurance and pension funding, except compulsory social security
6601 Life insurance
6602 Pension funding
6603 Non-life insurance
67 Activities auxiliary to financial intermediation
671 Activities auxiliary to financial intermediation, except insurance and pension funding
6711 Administration of financial markets
6712 Security dealing activities
6719 Activities auxiliary to financial intermediation n.e.c.
672 Activities auxiliary to insurance and pension funding
6720 Activities auxiliary to insurance and pension funding
K REAL ESTATE, RENTING AND BUSINESS SERVICE ACTIVITIES
70 Real estate activities
701 Real estate activities with own or leased property
7010 Real estate activities with own or leased property
702 Real estate activities on a fee or contract basis
7020 Real estate activities on a fee or contract basis
703 Operation of owner-occupied dwellings
7030 Operation of owner-occupied dwellings
71 Renting of machinery and equipment without operator and of personal and household goods
711 Renting of transport equipment
7111 Renting of land transport equipment
7112 Renting of water transport equipment
7113 Renting of air transport equipment
712 Renting of other machinery and equipment
7121 Renting of agricultural machinery and equipment
7122 Renting of construction and civil engineering machinery and equipment
7123 Renting of office machinery and equipment (including computers)
7129 Renting of other machinery and equipment n.e.c.
713 Renting of personal and household goods n.e.c.
7130 Renting of personal and household goods n.e.c.
72 Computer and related activities
721 Hardware consultancy
7210 Hardware consultancy
722 Software consultancy and supply
7220 Software consultancy and supply
723 Data processing
7230 Data processing
724 Database activities
7240 Database activities
725 Maintenance and repair of office, accounting and computing machinery
7250 Maintenance and repair of office, accounting and computing machinery
729 Other computer related activities
7290 Other computer related activities
73 Research and development
731 Research and experimental development on natural sciences and engineering
7310 Research and experimental development on natural sciences and engineering
732 Research and experimental development on social sciences and humanities
7320 Research and experimental development on social sciences and humanities
74 Other business activities
741 Legal, accounting and business consultancy activities
7411 Accounting, bookkeeping and auditing activities; tax consultancy
7412 Market research and public opinion polling
7413 Business and management consultancy activities
742 Architectural, engineering and other technical activities
7421 Architectural and engineering activities and related technical consultancy
7422 Technical testing and analysis
743 Advertising
7430 Advertising
749 Business activities n.e.c.
7491 Labour recruitment and provision of personnel
7492 Investigation and security activities
7493 Building-cleaning activities
7494 Photographic activities
7495 Packaging activities
7499 Other business activities n.e.c.
L PUBLIC ADMINISTRATION AND DEFENCE, COMPULSORY SOCIAL SECURITY
75 Public administration and defence; compulsory social security
751 Provision of public service
7511 Regulation and administration of health, education and culture (social services)
7512 Regulation and administration of business
7513 Regulation and administration of defence
7514 Regulation and administration of foreign affairs
7515 Regulation and administration of finance and treasury
7516 Regulation and administration of public services
7517 Regulation and administration of police, public order and safety activities
7519 General public service and administration, and social security n.e.c.
M EDUCATION
80 Education
801 Primary and top-up education
8011 Primary
8012 Primary top-up
802 Secondary and top-up education
8021 General secondary
8022 Top-up secondary
8023 Technical and vocational
803 Higher secondary education
8030 Higher secondary education
804 Tertiary education
8040 Tertiary education
805 Special education
8050 Special education
809 Adult and other education
8090 Adult and other education
N HEALTH AND SOCIAL WORK
85 Health and social work
851 Human health activities
8511 Hospital activities
8512 Medical and dental practice activities
8519 Other human health activities
852 Veterinary activities
8520 Veterinary activities
853 Community care services
8531 Residential care services (disabled, nursing homes)
8539 Non-residential care services (marriage counselling, etc.)
O OTHER COMMUNITY, SOCIAL AND PERSONAL SERVICE ACTIVITIES
90 Sewage and refuse disposal, sanitation and similar activities
900 Sewage and refuse disposal, sanitation and similar activities
9000 Sewage and refuse disposal, sanitation and similar activities
91 Activities of membership organizations n.e.c.
910 Activities of membership organizations
9101 Activities of business and employers organizations
9102 Activities of professional organizations
9103 Activities of trade unions
9104 Activities of religious organizations
9105 Activities of political organizations
9109 Activities of other membership organizations n.e.c.
92 Recreational, cultural and sporting activities
921 Motion picture, radio, television and other entertainment activities
9211 Motion picture and video production and distribution
9212 Motion picture projection
9213 Radio and television activities
9214 Dramatic arts, music and other arts activities
9219 Other entertainment activities n.e.c.
922 News agency activities
9220 News agency activities
923 Cultural, sporting and other recreational activities
9231 Library and archives activities
9232 Museum activities and preservation of historical sites and buildings
9233 Botanical and zoological gardens and nature reserves
9234 Sporting activities
9239 Other recreational and cultural activities
93 Other services
930 Other services
9301 Laundrettes, dry cleaning and other washing of personal and household textiles
9302 Hairdressing and other beauty treatments
9303 Funeral and related activities
9304 Shoe polishing and repair
9309 Personal services n.e.c.
P PRIVATE HOUSEHOLDS WITH EMPLOYED PERSONS
95 Private households with employed persons
950 Private households with employed persons
9500 Private households with employed persons
Q EXTRA-TERRITORIAL ORGANIZATIONS AND BODIES
99 Extra-territorial organizations and bodies
990 Extra-territorial organizations and bodies
9900 Extra-territorial organizations and bodies
`;

// PNGSIC[letter] = { title, divisions: [{ code, title, groups: [{ code, title, classes: [{ code, title }] }] }] }
export const PNGSIC = {};
{
  let letter; let division; let group;
  for (const line of SOURCE.split('\n').map((l) => l.trim()).filter(Boolean)) {
    const [, code, title] = line.match(/^(\S+)\s+(.+)$/);
    if (/^[A-Q]$/.test(code)) { letter = code; PNGSIC[letter] = { title, divisions: [] }; }
    else if (code.length === 2) { division = { code, title, groups: [] }; PNGSIC[letter].divisions.push(division); }
    else if (code.length === 3) { group = { code, title, classes: [] }; division.groups.push(group); }
    else if (code.length === 4) group.classes.push({ code, title });
  }
}

// ---------- IRC numbering (17 Dec 2026) ----------
// Business activities keep their letters (A … Q). Each counts as 1000, 2000 …
// 17000 for numbering its sub-activities: the PNGSIC 4-digit classes, numbered
// in order within the business activity, whose first digit is the first digit of
// that number: under A → 1001, 1002 …; under D → 4001 …; under J (10000) → 1001 ….
// The official PNGSIC class code is kept alongside (pngsicCodeOf) for officers.

export const LETTERS = Object.keys(PNGSIC); // A … Q

export function activityNumber(letter) { return (LETTERS.indexOf(letter) + 1) * 1000; }
// "D - MANUFACTURING" → "D"
function letterOfActivity(activity) {
  const l = String(activity || '').charAt(0);
  return LETTERS.includes(l) ? l : undefined;
}

// [{ division, items: [{ code, title, pngsic, label }] }] for a business activity ("D - MANUFACTURING").
export function subActivitiesOf(activity) {
  const letter = letterOfActivity(activity);
  if (!letter) return [];
  const first = String(activityNumber(letter))[0];
  let k = 0;
  return PNGSIC[letter].divisions.map((v) => ({
    division: v.title,
    items: v.groups.flatMap((g) => g.classes).map((c) => {
      const code = first + String(++k).padStart(3, '0');
      return { code, title: c.title, pngsic: c.code, label: `${code} - ${c.title}` };
    }),
  }));
}

// The official PNGSIC 4-digit class for a chosen sub-activity, or '' if it doesn't belong.
export function pngsicCodeOf(activity, subActivity) {
  for (const d of subActivitiesOf(activity)) {
    const hit = d.items.find((i) => i.label === subActivity);
    if (hit) return hit.pngsic;
  }
  return '';
}
