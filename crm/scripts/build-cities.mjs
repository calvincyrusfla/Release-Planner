// Builds public/cities.json: a compact gazetteer used to place contacts and tour
// stops on the map without any API key. Source: GeoNames via the all-the-cities
// npm package (CC BY 4.0, https://www.geonames.org/).
// Kept: every US/CA place with >= 1,000 people, every other place with >= 15,000.
// Row format: [name, adminCode, countryCode, lat, lon, population]
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const cities = require('all-the-cities');

const rows = cities
  .filter((c) => (['US', 'CA'].includes(c.country) ? c.population >= 1000 : c.population >= 15000))
  .map((c) => [
    c.name.split(',')[0].trim(), // 'Washington, D.C.' -> 'Washington'
    c.adminCode,
    c.country,
    Number(c.loc.coordinates[1].toFixed(4)),
    Number(c.loc.coordinates[0].toFixed(4)),
    c.population,
  ]);

writeFileSync(new URL('../public/cities.json', import.meta.url), JSON.stringify(rows));
console.log(`wrote ${rows.length} places to public/cities.json`);
