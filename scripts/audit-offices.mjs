#!/usr/bin/env node
/**
 * audit-offices.mjs
 * Fails the build if office facts drift between:
 *   - src/data/officeDirectory.ts (map pins, /locations/ cards, footer)
 *   - src/content/offices/*.mdx  (office pages + RoofingContractor JSON-LD)
 *   - public/llms.txt            (Offices section)
 * and if any "N states" coverage claim differs from the directory's state sets.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distRoot = path.join(root, 'dist');
const dist = fs.existsSync(path.join(distRoot, 'client')) ? path.join(distRoot, 'client') : distRoot;
const errors = [];

const dirSrc = fs.readFileSync(path.join(root, 'src/data/officeDirectory.ts'), 'utf8');

function parseDirectory() {
  const body = dirSrc.slice(dirSrc.indexOf('export const OFFICE_DIRECTORY'), dirSrc.indexOf('export const NC_PENDING'));
  const hours = dirSrc.match(/export const OFFICE_HOURS = '([^']+)'/)[1];
  const offices = [];
  for (const block of body.split(/\n  \{\n/).slice(1)) {
    const consts = {
      MAIN_PHONE: dirSrc.match(/export const MAIN_PHONE = '([^']*)'/)?.[1],
      MAIN_PHONE_TEL: dirSrc.match(/export const MAIN_PHONE_TEL = '([^']*)'/)?.[1],
      OFFICE_HOURS: dirSrc.match(/export const OFFICE_HOURS = '([^']*)'/)?.[1],
    };
    const get = (k) => {
      const lit = block.match(new RegExp(`\\n?\\s*${k}: '([^']*)'`))?.[1];
      if (lit !== undefined) return lit;
      const ref = block.match(new RegExp(`\\n?\\s*${k}: ([A-Z_]+),`))?.[1];
      return ref ? consts[ref] : undefined;
    };
    const num = (k) => Number(block.match(new RegExp(`\\n?\\s*${k}: (-?[\\d.]+)`))?.[1]);
    offices.push({
      slug: get('slug'), street: get('street'), city: get('city'), state: get('state'), zip: get('zip'),
      phone: get('phone'), lat: num('lat'), lng: num('lng'), hours,
    });
  }
  return offices;
}

function parseStates(name) {
  const m = dirSrc.match(new RegExp(`export const ${name} = \\[([^\\]]*)\\]`));
  return [...m[1].matchAll(/'([A-Z]{2})'/g)].map((x) => x[1]);
}

function parseOfficeMdx(slug) {
  const s = fs.readFileSync(path.join(root, `src/content/offices/${slug}.mdx`), 'utf8');
  const fm = s.split(/^---\s*$/m)[1];
  const get = (k) => fm.match(new RegExp(`^\\s*${k}: "([^"]*)"`, 'm'))?.[1];
  const num = (k) => {
    const v = fm.match(new RegExp(`^${k}: (-?[\\d.]+)`, 'm'))?.[1];
    return v === undefined ? undefined : Number(v);
  };
  return { street: get('street'), city: get('city'), state: get('state'), zip: get('zip'), phone: get('phone'), hours: get('hours'), lat: num('lat'), lng: num('lng') };
}

const directory = parseDirectory();
const servedCount = new Set([...parseStates('ACTIVE_STATES'), ...parseStates('LICENSED_STATES')]).size;

// 1. Directory vs content collection
const mdxFiles = fs.readdirSync(path.join(root, 'src/content/offices')).filter((f) => f.endsWith('.mdx')).map((f) => f.replace(/\.mdx$/, ''));
for (const slug of mdxFiles) {
  if (!directory.some((o) => o.slug === slug)) errors.push(`office content ${slug}.mdx has no officeDirectory entry`);
}
for (const o of directory) {
  if (!mdxFiles.includes(o.slug)) { errors.push(`officeDirectory ${o.slug} has no src/content/offices/${o.slug}.mdx`); continue; }
  const m = parseOfficeMdx(o.slug);
  for (const k of ['street', 'city', 'state', 'zip', 'phone', 'hours', 'lat', 'lng']) {
    if (m[k] !== o[k]) errors.push(`${o.slug}: ${k} differs — directory "${o[k]}" vs content "${m[k]}"`);
  }
}

// 2. llms.txt Offices section
const llms = fs.readFileSync(path.join(root, 'public/llms.txt'), 'utf8');
const officesSection = llms.slice(llms.indexOf('## Offices'), llms.indexOf('##', llms.indexOf('## Offices') + 3));
for (const o of directory) {
  const line = officesSection.split('\n').find((l) => l.includes(`/locations/${o.slug}/`));
  if (!line) { errors.push(`llms.txt Offices section missing /locations/${o.slug}/`); continue; }
  const nap = `${o.street}, ${o.city}, ${o.state} ${o.zip}`;
  if (!line.includes(nap)) errors.push(`llms.txt ${o.slug}: address differs from "${nap}"`);
  if (!line.includes(o.phone)) errors.push(`llms.txt ${o.slug}: phone differs from "${o.phone}"`);
}
if (!officesSection.includes(directory[0].hours)) errors.push(`llms.txt Offices section missing hours "${directory[0].hours}"`);

// 3. Built HTML checks
function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir)) {
    const f = path.join(dir, e);
    if (fs.statSync(f).isDirectory()) out.push(...walk(f));
    else if (e.endsWith('.html')) out.push(f);
  }
  return out;
}
const pages = fs.existsSync(dist) ? walk(dist) : [];
const staleHours = /Mon–Sat 7am–5pm/;
for (const file of pages) {
  const html = fs.readFileSync(file, 'utf8');
  const rel = path.relative(dist, file);
  if (staleHours.test(html)) errors.push(`${rel}: stale hours "Mon–Sat 7am–5pm"`);
  for (const m of html.matchAll(/\b(\d{1,2}) states\b/g)) {
    if (Number(m[1]) !== servedCount) errors.push(`${rel}: says "${m[0]}", state lists total ${servedCount}`);
  }
  for (const m of html.matchAll(/href="(\/locations\/[a-z0-9-]+\/)"/g)) {
    const target = path.join(dist, m[1], 'index.html');
    if (!fs.existsSync(target)) errors.push(`${rel}: links to missing ${m[1]}`);
  }
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let json;
    try { json = JSON.parse(m[1]); } catch (e) { errors.push(`${rel}: invalid JSON-LD (${e.message})`); continue; }
    const nodes = json['@graph'] ?? [json];
    for (const n of nodes) {
      if (n?.mainEntity?.['@type'] === 'ItemList') {
        for (const li of n.mainEntity.itemListElement ?? []) {
          const u = String(li.url ?? '');
          if (u.startsWith('/locations/') && !fs.existsSync(path.join(dist, u, 'index.html'))) {
            errors.push(`${rel}: schema ItemList links to missing ${u}`);
          }
        }
      }
    }
  }
}

// 4. Office page JSON-LD matches directory
for (const o of directory) {
  const file = path.join(dist, 'locations', o.slug, 'index.html');
  if (!fs.existsSync(file)) { errors.push(`built office page missing: /locations/${o.slug}/`); continue; }
  const html = fs.readFileSync(file, 'utf8');
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const biz = blocks.flatMap((b) => b['@graph'] ?? [b]).filter((n) => n['@type'] === 'RoofingContractor');
  if (biz.length !== 1) errors.push(`/locations/${o.slug}/: expected 1 RoofingContractor node, found ${biz.length}`);
  for (const b of biz) {
    const nap = `${o.street}, ${o.city}, ${o.state} ${o.zip}`;
    if (b.address?.streetAddress !== nap) errors.push(`/locations/${o.slug}/: schema streetAddress "${b.address?.streetAddress}" != "${nap}"`);
    if (b.telephone !== o.phone) errors.push(`/locations/${o.slug}/: schema telephone "${b.telephone}" != "${o.phone}"`);
    if (!b.openingHoursSpecification) errors.push(`/locations/${o.slug}/: schema missing openingHoursSpecification`);
  }
}

if (errors.length) {
  console.error(`[offices-audit] ❌ ${errors.length} issue(s):`);
  for (const e of errors) console.error(`- ${e}`);
  process.exit(1);
}
console.log(`[offices-audit] ✅ ${directory.length} offices consistent across directory, content, llms.txt and built HTML; served-state count ${servedCount}.`);
