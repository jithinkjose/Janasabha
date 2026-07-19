/** Seed / catalog of states, local bodies, and members for the citizen picker (POC). */

export const INDIAN_STATES = [
  'Kerala',
  'Tamil Nadu',
] as const;

export const BODY_TYPES = [
  'Legislative Assembly',
  'Gram Panchayat',
  'Block Panchayat',
  'District Panchayat',
  'Municipality',
  'Municipal Corporation',
] as const;

export type BodyType = (typeof BODY_TYPES)[number];

export type Representative = {
  /** Stable id for UI keys */
  id: string;
  name: string;
  /** E.164 or 10-digit; used for member login seed */
  phone: string;
  state: string;
  bodyType: BodyType;
  /** Ward / constituency / local body name */
  seat: string;
};

export const REPRESENTATIVES: Representative[] = [
  {
    id: 'kl-gp-ward12',
    name: 'Ward Councillor (Demo)',
    phone: '9999999999',
    state: 'Kerala',
    bodyType: 'Gram Panchayat',
    seat: 'Ward 12 — Sample Gram Panchayat',
  },
  {
    id: 'kl-gp-ward5',
    name: 'S. Remya',
    phone: '9999999991',
    state: 'Kerala',
    bodyType: 'Gram Panchayat',
    seat: 'Ward 5 — Cheranalloor GP',
  },
  {
    id: 'kl-bp-demo',
    name: 'Block President (Demo)',
    phone: '9999999992',
    state: 'Kerala',
    bodyType: 'Block Panchayat',
    seat: 'Ernakulam Block',
  },
  {
    id: 'kl-dp-demo',
    name: 'District Panchayat Member (Demo)',
    phone: '9999999993',
    state: 'Kerala',
    bodyType: 'District Panchayat',
    seat: 'Ernakulam District',
  },
  {
    id: 'kl-muni-demo',
    name: 'Municipal Councillor (Demo)',
    phone: '9999999994',
    state: 'Kerala',
    bodyType: 'Municipality',
    seat: 'Ward 8 — Aluva Municipality',
  },
  {
    id: 'kl-corp-demo',
    name: 'Corporation Councillor (Demo)',
    phone: '9999999995',
    state: 'Kerala',
    bodyType: 'Municipal Corporation',
    seat: 'Division 42 — Kochi Corporation',
  },
  {
    id: 'kl-mla-demo',
    name: 'MLA (Demo)',
    phone: '9999999996',
    state: 'Kerala',
    bodyType: 'Legislative Assembly',
    seat: 'Ernakulam LAC',
  },
  {
    id: 'tn-gp-demo',
    name: 'Panchayat Ward Member (Demo)',
    phone: '9999999997',
    state: 'Tamil Nadu',
    bodyType: 'Gram Panchayat',
    seat: 'Ward 3 — Sample Village Panchayat',
  },
  {
    id: 'tn-muni-demo',
    name: 'Municipal Councillor (TN Demo)',
    phone: '9999999998',
    state: 'Tamil Nadu',
    bodyType: 'Municipality',
    seat: 'Ward 10 — Sample Municipality',
  },
];

export function filterRepresentatives(
  state: string,
  bodyType: string
): Representative[] {
  return REPRESENTATIVES.filter(
    (r) => r.state === state && r.bodyType === bodyType
  );
}

export function findRepresentative(id: string): Representative | undefined {
  return REPRESENTATIVES.find((r) => r.id === id);
}

export function formatMemberLabel(r: Representative): string {
  return `${r.name} — ${r.seat}`;
}
