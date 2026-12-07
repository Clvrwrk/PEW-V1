/**
 * src/lib/schema/LocalBusiness.ts
 */
import { z } from 'zod';

const OfficeSchema = z.object({
  name: z.string(),
  address: z.string(),
  phone: z.string().nullable(),
  email: z.string(),
  url: z.string(),
  image: z.string().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  licenseDisplay: z.string().optional(),
});

/** Office hours, identical to the visible "Mon-Fri: 7am - 6pm" on every office page. */
const OFFICE_OPENING_HOURS = {
  "@type": "OpeningHoursSpecification",
  "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
  "opens": "07:00",
  "closes": "18:00",
};

export function localBusinessSchema(officeData: any) {
  const office = OfficeSchema.parse(officeData);

  return {
    "@type": "RoofingContractor",
    "@id": `${office.url}#office`,
    "name": `Pro Exteriors - ${office.name}`,
    "address": {
      "@type": "PostalAddress",
      "streetAddress": office.address,
      "addressLocality": office.name.split(',')[0].trim(),
      "addressRegion": office.name.split(',')[1]?.trim() || "TX",
      "addressCountry": "US"
    },
    "geo": office.lat && office.lng ? {
      "@type": "GeoCoordinates",
      "latitude": office.lat,
      "longitude": office.lng
    } : undefined,
    "url": office.url,
    "telephone": office.phone,
    "email": office.email,
    "openingHoursSpecification": [OFFICE_OPENING_HOURS],
    "image": office.image || "https://proexteriorsus.com/Logos/pro-exteriors-logo-light.webp",
    ...(office.licenseDisplay
      ? {
          identifier: {
            "@type": "PropertyValue",
            name: "Contractor license",
            value: office.licenseDisplay,
          },
        }
      : {}),
  };
}

export function localBusinessAreaSchema(city: string, region: string = "TX") {
  return {
    "@type": "RoofingContractor",
    "name": `Pro Exteriors - ${city} Roofing Services`,
    "areaServed": {
      "@type": "City",
      "name": city,
      "containsPlace": {
        "@type": "State",
        "name": region
      }
    }
  };
}
