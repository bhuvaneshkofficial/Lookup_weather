export type TerrainType = 'plains' | 'hill_mid' | 'hill_high' | 'coastal';
export type RailAccess = 'regular' | 'heritage' | 'limited' | 'none';

export interface PlaceContext {
  matched: boolean;
  canonicalName?: string;
  terrain: TerrainType;
  isHillStation: boolean;
  isGhatRoads: boolean;
  elevationLabel?: string;
  /** Extra perceived cooling offset (°C) due to elevation, shade, mist, and valley winds. */
  chillOffsetC: number;
  railAccess: RailAccess;
  /** Nearest broad-gauge / mainline station when direct regular rail isn't available. */
  nearestStation?: string;
  /** Special road restriction (e.g., Matheran is vehicle-free). */
  noPrivateCars?: boolean;
  /** Optional short badge shown on hill-station views. */
  contextLabel?: string;
}

interface PlaceEntry extends Omit<PlaceContext, 'matched' | 'isHillStation' | 'isGhatRoads'> {
  canonicalName: string;
  aliases: string[];
  isGhatRoads?: boolean;
}

const DEFAULT_PLACE_CONTEXT: PlaceContext = {
  matched: false,
  terrain: 'plains',
  isHillStation: false,
  isGhatRoads: false,
  chillOffsetC: 0,
  railAccess: 'regular',
};

const INDIAN_PLACE_DIRECTORY: PlaceEntry[] = [
  // === Tamil Nadu Hill Stations ===
  {
    canonicalName: 'Ooty',
    aliases: ['ooty', 'ootacamund', 'udhagamandalam', 'udagamandalam', 'nilgiris'],
    terrain: 'hill_high',
    isGhatRoads: true,
    elevationLabel: '~2,240 m',
    chillOffsetC: 4,
    railAccess: 'heritage',
    nearestStation: 'Mettupalayam (~46 km)',
    contextLabel: 'Hill station · ~2,240 m',
  },
  {
    canonicalName: 'Coonoor',
    aliases: ['coonoor', 'conoor'],
    terrain: 'hill_high',
    isGhatRoads: true,
    elevationLabel: '~1,850 m',
    chillOffsetC: 4,
    railAccess: 'heritage',
    nearestStation: 'Mettupalayam (~33 km)',
    contextLabel: 'Hill station · ~1,850 m',
  },
  {
    canonicalName: 'Kotagiri',
    aliases: ['kotagiri', 'kothagiri'],
    terrain: 'hill_high',
    isGhatRoads: true,
    elevationLabel: '~1,790 m',
    chillOffsetC: 4,
    railAccess: 'none',
    nearestStation: 'Mettupalayam (~33 km)',
    contextLabel: 'Hill station · ~1,790 m',
  },
  {
    canonicalName: 'Kodaikanal',
    aliases: ['kodaikanal', 'kodai'],
    terrain: 'hill_high',
    isGhatRoads: true,
    elevationLabel: '~2,130 m',
    chillOffsetC: 4,
    railAccess: 'none',
    nearestStation: 'Kodai Road (~80 km)',
    contextLabel: 'Hill station · ~2,130 m',
  },
  {
    canonicalName: 'Yercaud',
    aliases: ['yercaud', 'yercad', 'shevaroy'],
    terrain: 'hill_mid',
    isGhatRoads: true,
    elevationLabel: '~1,515 m',
    chillOffsetC: 3.5,
    railAccess: 'none',
    nearestStation: 'Salem Jn (~30 km)',
    contextLabel: 'Hill station · ~1,515 m',
  },
  {
    canonicalName: 'Valparai',
    aliases: ['valparai'],
    terrain: 'hill_mid',
    isGhatRoads: true,
    elevationLabel: '~1,190 m',
    chillOffsetC: 3.5,
    railAccess: 'none',
    nearestStation: 'Pollachi Jn (~65 km)',
    contextLabel: 'Hill station · ~1,190 m',
  },
  {
    canonicalName: 'Yelagiri',
    aliases: ['yelagiri', 'elagiri'],
    terrain: 'hill_mid',
    isGhatRoads: true,
    elevationLabel: '~1,110 m',
    chillOffsetC: 3,
    railAccess: 'none',
    nearestStation: 'Jolarpettai Jn (~20 km)',
    contextLabel: 'Hill station · ~1,110 m',
  },
  {
    canonicalName: 'Kolli Hills',
    aliases: ['kolli hills', 'kollimalai', 'kolli'],
    terrain: 'hill_mid',
    isGhatRoads: true,
    elevationLabel: '~1,200 m',
    chillOffsetC: 3,
    railAccess: 'none',
    nearestStation: 'Namakkal (~55 km)',
    contextLabel: 'Hill station · ~1,200 m',
  },

  // === Kerala Hill Stations ===
  {
    canonicalName: 'Munnar',
    aliases: ['munnar', 'devikulam'],
    terrain: 'hill_high',
    isGhatRoads: true,
    elevationLabel: '~1,600 m',
    chillOffsetC: 4,
    railAccess: 'none',
    nearestStation: 'Aluva (~110 km)',
    contextLabel: 'Hill station · ~1,600 m',
  },
  {
    canonicalName: 'Wayanad',
    aliases: ['wayanad', 'kalpetta', 'sulthan bathery', 'mananthavady', 'vythiri'],
    terrain: 'hill_mid',
    isGhatRoads: true,
    elevationLabel: '~900 m',
    chillOffsetC: 3,
    railAccess: 'none',
    nearestStation: 'Kozhikode (~80 km)',
    contextLabel: 'Hill district · ~900 m',
  },
  {
    canonicalName: 'Vagamon',
    aliases: ['vagamon'],
    terrain: 'hill_mid',
    isGhatRoads: true,
    elevationLabel: '~1,100 m',
    chillOffsetC: 3,
    railAccess: 'none',
    nearestStation: 'Kottayam (~64 km)',
    contextLabel: 'Hill station · ~1,100 m',
  },
  {
    canonicalName: 'Thekkady',
    aliases: ['thekkady', 'kumily', 'periyar'],
    terrain: 'hill_mid',
    isGhatRoads: true,
    elevationLabel: '~900 m',
    chillOffsetC: 2.5,
    railAccess: 'none',
    nearestStation: 'Kottayam (~110 km)',
    contextLabel: 'Hill station · ~900 m',
  },
  {
    canonicalName: 'Ponmudi',
    aliases: ['ponmudi'],
    terrain: 'hill_mid',
    isGhatRoads: true,
    elevationLabel: '~1,100 m',
    chillOffsetC: 3,
    railAccess: 'none',
    nearestStation: 'Thiruvananthapuram (~55 km)',
    contextLabel: 'Hill station · ~1,100 m',
  },

  // === Karnataka Hill Stations ===
  {
    canonicalName: 'Coorg',
    aliases: ['coorg', 'madikeri', 'mercara', 'kodagu', 'kushalnagar', 'virajpet'],
    terrain: 'hill_mid',
    isGhatRoads: true,
    elevationLabel: '~1,150 m',
    chillOffsetC: 3.5,
    railAccess: 'none',
    nearestStation: 'Mysuru Jn (~106 km)',
    contextLabel: 'Hill station · ~1,150 m',
  },
  {
    canonicalName: 'Chikmagalur',
    aliases: ['chikmagalur', 'chikkamagaluru', 'mullayanagiri'],
    terrain: 'hill_mid',
    isGhatRoads: true,
    elevationLabel: '~1,090 m',
    chillOffsetC: 3,
    railAccess: 'limited',
    nearestStation: 'Kadur Jn (~40 km)',
    contextLabel: 'Hill station · ~1,090 m',
  },
  {
    canonicalName: 'Sakleshpur',
    aliases: ['sakleshpur', 'sakaleshpura'],
    terrain: 'hill_mid',
    isGhatRoads: true,
    elevationLabel: '~950 m',
    chillOffsetC: 2.5,
    railAccess: 'limited',
    nearestStation: 'Hassan Jn (~42 km)',
    contextLabel: 'Hill town · ~950 m',
  },

  // === Andhra / Telangana / Odisha Hills ===
  {
    canonicalName: 'Araku Valley',
    aliases: ['araku', 'araku valley'],
    terrain: 'hill_mid',
    isGhatRoads: true,
    elevationLabel: '~910 m',
    chillOffsetC: 3,
    railAccess: 'limited',
    nearestStation: 'Visakhapatnam (~115 km)',
    contextLabel: 'Hill station · ~910 m',
  },
  {
    canonicalName: 'Horsley Hills',
    aliases: ['horsley hills', 'horsley'],
    terrain: 'hill_mid',
    isGhatRoads: true,
    elevationLabel: '~1,290 m',
    chillOffsetC: 3,
    railAccess: 'none',
    nearestStation: 'Madanapalle Rd (~28 km)',
    contextLabel: 'Hill station · ~1,290 m',
  },

  // === Maharashtra & Western Ghats ===
  {
    canonicalName: 'Mahabaleshwar',
    aliases: ['mahabaleshwar'],
    terrain: 'hill_mid',
    isGhatRoads: true,
    elevationLabel: '~1,350 m',
    chillOffsetC: 3.5,
    railAccess: 'none',
    nearestStation: 'Satara (~60 km)',
    contextLabel: 'Hill station · ~1,350 m',
  },
  {
    canonicalName: 'Panchgani',
    aliases: ['panchgani'],
    terrain: 'hill_mid',
    isGhatRoads: true,
    elevationLabel: '~1,290 m',
    chillOffsetC: 3.5,
    railAccess: 'none',
    nearestStation: 'Satara (~45 km)',
    contextLabel: 'Hill station · ~1,290 m',
  },
  {
    canonicalName: 'Matheran',
    aliases: ['matheran'],
    terrain: 'hill_mid',
    isGhatRoads: true,
    elevationLabel: '~800 m',
    chillOffsetC: 2.5,
    railAccess: 'heritage',
    nearestStation: 'Neral (~21 km)',
    noPrivateCars: true,
    contextLabel: 'Car-free hill town · ~800 m',
  },
  {
    canonicalName: 'Lonavala',
    aliases: ['lonavala', 'lonavla', 'khandala'],
    terrain: 'hill_mid',
    isGhatRoads: true,
    elevationLabel: '~625 m',
    chillOffsetC: 2,
    railAccess: 'regular',
    contextLabel: 'Hill station · ~625 m',
  },
  {
    canonicalName: 'Lavasa',
    aliases: ['lavasa'],
    terrain: 'hill_mid',
    isGhatRoads: true,
    elevationLabel: '~640 m',
    chillOffsetC: 2,
    railAccess: 'none',
    nearestStation: 'Pune Jn (~60 km)',
    contextLabel: 'Hill town · ~640 m',
  },

  // === Rajasthan / MP ===
  {
    canonicalName: 'Mount Abu',
    aliases: ['mount abu', 'mt abu'],
    terrain: 'hill_mid',
    isGhatRoads: true,
    elevationLabel: '~1,220 m',
    chillOffsetC: 3,
    railAccess: 'none',
    nearestStation: 'Abu Road (~28 km)',
    contextLabel: 'Hill station · ~1,220 m',
  },

  // === North India & Himalayas ===
  {
    canonicalName: 'Shimla',
    aliases: ['shimla', 'simla'],
    terrain: 'hill_high',
    isGhatRoads: true,
    elevationLabel: '~2,275 m',
    chillOffsetC: 4.5,
    railAccess: 'heritage',
    nearestStation: 'Kalka (~96 km)',
    contextLabel: 'Hill station · ~2,275 m',
  },
  {
    canonicalName: 'Manali',
    aliases: ['manali', 'kullu', 'kasol', 'solang'],
    terrain: 'hill_high',
    isGhatRoads: true,
    elevationLabel: '~2,050 m',
    chillOffsetC: 5,
    railAccess: 'none',
    nearestStation: 'Chandigarh (~250 km)',
    contextLabel: 'Hill station · ~2,050 m',
  },
  {
    canonicalName: 'Dharamshala',
    aliases: ['dharamshala', 'dharmsala', 'mcleod ganj', 'mcleodganj'],
    terrain: 'hill_high',
    isGhatRoads: true,
    elevationLabel: '~1,460 m',
    chillOffsetC: 4,
    railAccess: 'none',
    nearestStation: 'Pathankot (~85 km)',
    contextLabel: 'Hill station · ~1,460 m',
  },
  {
    canonicalName: 'Dalhousie',
    aliases: ['dalhousie'],
    terrain: 'hill_high',
    isGhatRoads: true,
    elevationLabel: '~1,970 m',
    chillOffsetC: 4.5,
    railAccess: 'none',
    nearestStation: 'Pathankot (~80 km)',
    contextLabel: 'Hill station · ~1,970 m',
  },
  {
    canonicalName: 'Mussoorie',
    aliases: ['mussoorie', 'landour'],
    terrain: 'hill_high',
    isGhatRoads: true,
    elevationLabel: '~2,005 m',
    chillOffsetC: 4.5,
    railAccess: 'none',
    nearestStation: 'Dehradun (~36 km)',
    contextLabel: 'Hill station · ~2,005 m',
  },
  {
    canonicalName: 'Nainital',
    aliases: ['nainital', 'bhimtal'],
    terrain: 'hill_high',
    isGhatRoads: true,
    elevationLabel: '~2,085 m',
    chillOffsetC: 4.5,
    railAccess: 'none',
    nearestStation: 'Kathgodam (~35 km)',
    contextLabel: 'Hill station · ~2,085 m',
  },
  {
    canonicalName: 'Auli',
    aliases: ['auli', 'joshimath'],
    terrain: 'hill_high',
    isGhatRoads: true,
    elevationLabel: '~2,800 m',
    chillOffsetC: 6,
    railAccess: 'none',
    nearestStation: 'Rishikesh (~255 km)',
    contextLabel: 'Alpine hill town · ~2,800 m',
  },
  {
    canonicalName: 'Leh',
    aliases: ['leh', 'ladakh'],
    terrain: 'hill_high',
    isGhatRoads: true,
    elevationLabel: '~3,500 m',
    chillOffsetC: 6,
    railAccess: 'none',
    nearestStation: 'Jammu Tawi (~700 km)',
    contextLabel: 'High-altitude · ~3,500 m',
  },
  {
    canonicalName: 'Spiti',
    aliases: ['spiti', 'kaza'],
    terrain: 'hill_high',
    isGhatRoads: true,
    elevationLabel: '~3,800 m',
    chillOffsetC: 6,
    railAccess: 'none',
    nearestStation: 'Shimla (~420 km)',
    contextLabel: 'High-altitude · ~3,800 m',
  },
  {
    canonicalName: 'Gulmarg',
    aliases: ['gulmarg'],
    terrain: 'hill_high',
    isGhatRoads: true,
    elevationLabel: '~2,650 m',
    chillOffsetC: 5.5,
    railAccess: 'none',
    nearestStation: 'Srinagar (~52 km)',
    contextLabel: 'Alpine hill town · ~2,650 m',
  },
  {
    canonicalName: 'Pahalgam',
    aliases: ['pahalgam'],
    terrain: 'hill_high',
    isGhatRoads: true,
    elevationLabel: '~2,130 m',
    chillOffsetC: 4.5,
    railAccess: 'none',
    nearestStation: 'Anantnag (~45 km)',
    contextLabel: 'Hill station · ~2,130 m',
  },

  // === East & North-East India ===
  {
    canonicalName: 'Darjeeling',
    aliases: ['darjeeling', 'kurseong'],
    terrain: 'hill_high',
    isGhatRoads: true,
    elevationLabel: '~2,045 m',
    chillOffsetC: 4.5,
    railAccess: 'heritage',
    nearestStation: 'New Jalpaiguri (~88 km)',
    contextLabel: 'Hill station · ~2,045 m',
  },
  {
    canonicalName: 'Kalimpong',
    aliases: ['kalimpong'],
    terrain: 'hill_mid',
    isGhatRoads: true,
    elevationLabel: '~1,250 m',
    chillOffsetC: 3.5,
    railAccess: 'none',
    nearestStation: 'New Jalpaiguri (~70 km)',
    contextLabel: 'Hill town · ~1,250 m',
  },
  {
    canonicalName: 'Gangtok',
    aliases: ['gangtok', 'pelling', 'sikkim'],
    terrain: 'hill_high',
    isGhatRoads: true,
    elevationLabel: '~1,650 m',
    chillOffsetC: 4.5,
    railAccess: 'none',
    nearestStation: 'New Jalpaiguri (~125 km)',
    contextLabel: 'Hill capital · ~1,650 m',
  },
  {
    canonicalName: 'Shillong',
    aliases: ['shillong', 'cherrapunji', 'sohra', 'meghalaya'],
    terrain: 'hill_mid',
    isGhatRoads: true,
    elevationLabel: '~1,525 m',
    chillOffsetC: 3.5,
    railAccess: 'none',
    nearestStation: 'Guwahati (~100 km)',
    contextLabel: 'Hill capital · ~1,525 m',
  },
  {
    canonicalName: 'Tawang',
    aliases: ['tawang'],
    terrain: 'hill_high',
    isGhatRoads: true,
    elevationLabel: '~3,048 m',
    chillOffsetC: 6,
    railAccess: 'none',
    nearestStation: 'Rangapara (~320 km)',
    contextLabel: 'High-altitude · ~3,048 m',
  },

  // === Popular Non-Hill Towns Without Direct Railway Station ===
  {
    canonicalName: 'Mahabalipuram',
    aliases: ['mahabalipuram', 'mamallapuram'],
    terrain: 'coastal',
    isGhatRoads: false,
    chillOffsetC: 0,
    railAccess: 'none',
    nearestStation: 'Chengalpattu (~29 km)',
    contextLabel: 'Coastal town · Road only',
  },
  {
    canonicalName: 'Alibaug',
    aliases: ['alibaug', 'alibag'],
    terrain: 'coastal',
    isGhatRoads: false,
    chillOffsetC: 0,
    railAccess: 'none',
    nearestStation: 'Pen (~29 km)',
    contextLabel: 'Coastal town · Road/ferry',
  },
  {
    canonicalName: 'Auroville',
    aliases: ['auroville'],
    terrain: 'coastal',
    isGhatRoads: false,
    chillOffsetC: 0,
    railAccess: 'none',
    nearestStation: 'Puducherry (~12 km)',
  },
  {
    canonicalName: 'Port Blair',
    aliases: ['port blair', 'sri vijaya puram', 'andaman'],
    terrain: 'coastal',
    isGhatRoads: false,
    chillOffsetC: 0,
    railAccess: 'none',
    nearestStation: 'No rail (island)',
    contextLabel: 'Island · Road/ferry only',
  },
  {
    canonicalName: 'Gokarna',
    aliases: ['gokarna'],
    terrain: 'coastal',
    isGhatRoads: false,
    chillOffsetC: 0,
    railAccess: 'limited',
    nearestStation: 'Gokarna Road (~10 km)',
  },
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function getPlaceContext(cityName: string, region = ''): PlaceContext {
  const haystack = `${cityName} ${region}`.trim().toLowerCase();
  if (!haystack) return DEFAULT_PLACE_CONTEXT;

  for (const entry of INDIAN_PLACE_DIRECTORY) {
    if (
      entry.aliases.some((alias) => {
        const pattern = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(alias)}(?:$|[^a-z0-9])`);
        return pattern.test(haystack);
      })
    ) {
      return {
        matched: true,
        canonicalName: entry.canonicalName,
        terrain: entry.terrain,
        isHillStation: entry.terrain === 'hill_mid' || entry.terrain === 'hill_high',
        isGhatRoads: Boolean(entry.isGhatRoads),
        elevationLabel: entry.elevationLabel,
        chillOffsetC: entry.chillOffsetC,
        railAccess: entry.railAccess,
        nearestStation: entry.nearestStation,
        noPrivateCars: entry.noPrivateCars,
        contextLabel: entry.contextLabel,
      };
    }
  }

  return DEFAULT_PLACE_CONTEXT;
}
