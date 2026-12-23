/**
 * Which systems of the EPSG have the northing or latitude first, and which the
 * easting or longitude.
 *
 * This is kept by hand and is not a copy of the EPSG Dataset, whose terms do not
 * fit the licence of this package. It has the geographic systems and the
 * national grids that are in common use. Of any other the order is not known,
 * which is better than a wrong one. Neither list has those with a southing or
 * westing.
 */

type Range = readonly [first: number, last: number];

const within = (code: number, ranges: readonly Range[]): boolean =>
  ranges.some(([first, last]) => code >= first && code <= last);

/** Most codes from 4000 to 4999 are geographic systems. These are not, and have x first. */
const X_FIRST_IN_4000S: readonly Range[] = [
  [4000, 4000], // Geocentric
  [4039, 4039], // Geocentric
  [4048, 4051], // Congo
  [4056, 4073], // Congo, and geocentric
  [4079, 4079], // Geocentric
  [4082, 4100], // Canary Islands, World Equidistant Cylindrical, Denmark
  [4217, 4217], // Alaska, in feet
  [4330, 4338], // Geocentric
  [4385, 4385], // Geocentric
  [4387, 4387], // Geocentric
  [4389, 4415], // United States
  [4418, 4433], // United States
  [4437, 4462], // United States
  [4465, 4465], // Geocentric
  [4467, 4468], // Saint Pierre and Miquelon
  [4471, 4471], // Mayotte
  [4473, 4474], // Geocentric, Mayotte
  [4479, 4479], // China, geocentric
  [4481, 4481], // Mexico, geocentric
  [4484, 4489], // Mexico
  [4556, 4556], // Geocentric
  [4559, 4559], // French Antilles
  [4647, 4647], // Germany, UTM with the zone in the easting
  [4826, 4826], // Cape Verde
  [4897, 4897], // Geocentric
  [4899, 4899], // Geocentric
  [4910, 4920], // Geocentric
];
/** Where each even code is a geocentric system, and the odd one after it the same with a height. */
const EVEN_IS_GEOCENTRIC: readonly Range[] = [
  [4328, 4384],
  [4882, 4896],
  [4906, 4998],
];

const NORTHING_FIRST: readonly Range[] = [
  // Geographic
  [5340, 5340], // Argentina
  [6318, 6319], // United States
  [6706, 6706], // Italy
  [7843, 7844], // Australia
  [9053, 9057], // Realizations of WGS 84
  [5527, 5527], // Brazil
  [6322, 6322], // Pacific
  [6365, 6365], // Mexico
  [6696, 6696], // Japan, with a height
  [7409, 7409], // Europe, with a height
  [7423, 7423], // Europe, with a height
  [7683, 7683], // Russia
  [7912, 7912], // ITRF2014
  [8998, 9000], // ITRF
  [9518, 9518], // WGS 84, with a height
  [9989, 9990], // ITRF2020
  // Projected
  [2036, 2036], // New Brunswick
  [2105, 2132], // New Zealand
  [2176, 2180], // Poland
  [2193, 2193], // New Zealand
  [2326, 2326], // Hong Kong
  [2327, 2442], // China, and Finland
  [2443, 2461], // Japan, JGD2000
  [2953, 2953], // New Brunswick
  [3006, 3030], // Sweden
  [3034, 3035], // Europe
  [3038, 3051], // Europe
  [3059, 3059], // Latvia
  [3068, 3068], // Berlin
  [3114, 3118], // Colombia
  [3126, 3138], // Finland
  [3300, 3301], // Estonia
  [3328, 3335], // Poland, and Pulkovo 1942(58)
  [3346, 3346], // Lithuania
  [3386, 3387], // Finland
  [3414, 3414], // Singapore
  [3416, 3416], // Austria
  [3844, 3844], // Romania
  [3873, 3885], // Finland
  [5048, 5048], // Finland
  [5105, 5130], // Norway
  [5173, 5188], // Korea
  [5253, 5259], // Turkey
  [5269, 5275], // Turkey
  [5343, 5349], // Argentina
  [5651, 5653], // Germany
  [5845, 5857], // Sweden, with a height
  [6668, 6687], // Japan, JGD2011
  [6697, 6697], // Japan, with a height
  [6870, 6870], // Albania
  [6875, 6876], // Italy
  [9377, 9377], // Colombia
  [22171, 22177], // Argentina
  [25884, 25884], // Baltic
  [27205, 27232], // New Zealand
  [28402, 28432], // Pulkovo 1942
  [30161, 30179], // Japan
  [31251, 31259], // Austria
  [31275, 31290], // Balkans, Austria
  [31466, 31469], // Germany, Gauss-Krüger
  [31700, 31700], // Romania
  [32661, 32661], // North pole
  [32761, 32761], // South pole
];

const EASTING_FIRST: readonly Range[] = [
  [2039, 2039], // Israel
  [2056, 2056], // Switzerland
  [2100, 2100], // Greece
  [2154, 2154], // France
  [2157, 2158], // Ireland
  [2222, 2289], // United States
  [2759, 2866], // United States
  [2945, 2952], // Canada
  [2955, 2962], // Canada
  [3003, 3004], // Italy
  [3031, 3031], // Antarctic
  [3067, 3067], // Finland
  [3078, 3091], // United States
  [3111, 3112], // Australia
  [3154, 3160], // Canada
  [3174, 3175], // Great Lakes
  [3347, 3347], // Canada
  [3395, 3395], // World Mercator
  [3410, 3413], // NSIDC
  [3571, 3576], // Arctic
  [3577, 3577], // Australia
  [3763, 3763], // Portugal
  [3765, 3765], // Croatia
  [3794, 3794], // Slovenia
  [3812, 3812], // Belgium
  [3857, 3857], // Web Mercator
  [3942, 3950], // France
  [3976, 3979], // NSIDC, Canada
  [3995, 3996], // Arctic
  [5041, 5042], // Poles
  [5070, 5072], // United States
  [5514, 5514], // Czechia and Slovakia
  [5554, 5556], // Germany, with a height
  [5698, 5699], // France, with a height
  [5880, 5880], // Brazil
  [5972, 5976], // Norway, with a height
  [6339, 6348], // United States
  [6931, 6933], // NSIDC
  [7405, 7405], // Great Britain, with a height
  [7415, 7415], // Netherlands, with a height
  [7846, 7859], // Australia
  [20248, 20258], // Australia
  [21781, 21782], // Switzerland
  [23028, 23038], // Europe, UTM
  [23700, 23700], // Hungary
  [25828, 25838], // Europe, UTM
  [26701, 26722], // North America, UTM
  [26901, 26923], // North America, UTM
  [26929, 26998], // United States
  [27561, 27564], // France
  [27571, 27574], // France
  [27700, 27700], // Great Britain
  [28348, 28358], // Australia
  [28991, 28992], // Netherlands
  [29900, 29903], // Ireland
  [31370, 31370], // Belgium
  [31965, 31985], // South America, UTM
  [32001, 32058], // United States
  [32100, 32199], // United States
  [32601, 32660], // UTM, north
  [32701, 32760], // UTM, south
];

function isNorthingFirstIn4000s(code: number): boolean {
  const isGeocentric = code % 2 === 0 && within(code, EVEN_IS_GEOCENTRIC);
  return !isGeocentric && !within(code, X_FIRST_IN_4000S);
}

/**
 * The order that the EPSG has the axes of the system `code` in: `"yx"` with the
 * northing or latitude first. `undefined` when it is not known.
 */
export function axisOrderOf(code: number): "xy" | "yx" | undefined {
  if (code >= 4000 && code < 5000) {
    return isNorthingFirstIn4000s(code) ? "yx" : "xy";
  }
  return within(code, NORTHING_FIRST) ? "yx" : within(code, EASTING_FIRST) ? "xy" : undefined;
}
