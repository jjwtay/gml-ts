/**
 * Which systems of the EPSG have the northing or latitude first.
 *
 * This is kept by hand and is not a copy of the EPSG Dataset, whose terms do not
 * fit the licence of this package. It has the geographic systems and the
 * national grids that are in common use.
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

/** Whether the EPSG has the northing or latitude first in the system `code`. */
export function isNorthingFirst(code: number): boolean {
  return code >= 4000 && code < 5000
    ? !within(code, X_FIRST_IN_4000S) && !(code % 2 === 0 && within(code, EVEN_IS_GEOCENTRIC))
    : within(code, NORTHING_FIRST);
}
