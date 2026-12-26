import type { Region, Role, SchoolData } from '@/types'

/**
 * The sample school is written once (International School, Pakistan). The US and European versions are the
 * same records with names, money, places and wording swapped, so every screen and
 * total stays consistent. All schools and people are fictional.
 */
export interface RegionProfile {
  id: Region
  label: string
  payMethods: string[]
  languages: ('en' | 'ur')[]
  channel: 'WhatsApp' | 'Website'
  greeting: string
  documents: string
}

export const REGIONS: Record<Region, RegionProfile> = {
  us: {
    id: 'us',
    label: 'United States (USD)',
    payMethods: ['Debit or credit card', 'Bank transfer (ACH)', 'Apple Pay', 'Google Pay'],
    languages: ['en'],
    channel: 'Website',
    greeting: 'Hello!',
    documents: 'a birth certificate, proof of address, immunization records and the last report card',
  },
  eu: {
    id: 'eu',
    label: 'Europe (EUR)',
    payMethods: ['SEPA bank transfer', 'Debit or credit card', 'iDEAL', 'Apple Pay'],
    languages: ['en'],
    channel: 'WhatsApp',
    greeting: 'Hello!',
    documents: 'a birth certificate, proof of address, a parent’s ID and the last school report',
  },
  pk: {
    id: 'pk',
    label: 'Pakistan sample (PKR)',
    payMethods: ['1Bill bank app', 'JazzCash', 'Easypaisa', 'Raast QR', 'Debit or credit card'],
    languages: ['en', 'ur'],
    channel: 'WhatsApp',
    greeting: 'Assalam-o-alaikum!',
    documents: 'the child’s B-Form, a parent’s CNIC copy, two photographs and the last report card',
  },
}

export const basePersonas: Record<Role, string> = {
  admin: 'Bilal Ahmed',
  principal: 'Dr. Farah Naveed',
  teacher: 'Ayesha Siddiqui',
  student: 'Zara Khan',
  parent: 'Sana Khan',
}

interface Swap {
  school: string
  logo: string
  domain: string
  timezone: string
  locale: string
  currency: string
  dateFormat: SchoolData['settings']['dateFormat']
  phone: (last: string) => string
  streets: string[]
  money: Record<number, number>
  /** Names that appear in the demo script are fixed; the rest come from the pools. */
  first: Record<string, string>
  last: Record<string, string>
  firstPool: string[]
  lastPool: string[]
}

const words = (s: string) => s.split(' ')

const SWAPS: Record<Exclude<Region, 'pk'>, Swap> = {
  us: {
    school: 'Lincoln Ridge Academy',
    logo: 'LR',
    domain: 'lincolnridge',
    timezone: 'America/New_York',
    locale: 'en-US',
    currency: 'USD',
    dateFormat: 'MM/DD/YYYY',
    phone: (n) => `(555) 010-${n}`,
    streets: ['Maple Avenue', 'Oak Street', 'Cedar Lane', 'Birch Road', 'Elm Drive'],
    money: { 6500: 650, 2500: 120, 1500: 75, 650: 65 },
    first: { Zara: 'Zoe', Ibrahim: 'Ethan', Sana: 'Sarah', Bilal: 'David', Farah: 'Laura', Ayesha: 'Emily', Adam: 'Adam' },
    last: { Khan: 'Carter', Ahmed: 'Miller', Naveed: 'Bennett', Siddiqui: 'Hart', Sheikh: 'Brooks' },
    firstPool: words(
      'Liam Olivia Noah Emma Mason Ava Lucas Sophia Logan Mia Elijah Harper James Amelia Aiden Ella Jackson Scarlett Carter Grace Owen Chloe Wyatt Lily Jack Nora Luke Hazel Henry Violet Levi Aurora Isaac Stella Gabriel Hannah Julian Addison Mateo Lucy Anthony Paisley Dylan Naomi Leo Elena Lincoln Maya Caleb Ariana Asher Allison Thomas Gabriella Hudson Alice Ezra Madelyn Charles Cora Josiah Ruby Isaiah Eva Andrew Serenity Elias Autumn Joshua Adeline Nathan Hailey Christian Gianna Ryan Valentina Miles Isla Aaron Eliana Cameron Quinn Connor Nevaeh Jeremiah Ivy Ezekiel Sadie',
    ),
    lastPool: words(
      'Johnson Williams Jones Garcia Davis Rodriguez Wilson Anderson Taylor Thomas Moore Jackson Martin Lee Perez Thompson White Harris Sanchez Clark Ramirez Lewis Robinson Walker Young Allen King Wright Scott Torres Nguyen Hill Flores Green Adams Nelson Baker Hall Rivera Campbell Mitchell Roberts Gomez Phillips Evans Turner Diaz Parker Cruz Edwards Collins Reyes Stewart Morris Morales Murphy Cook Rogers Gutierrez Ortiz Morgan Cooper Peterson Bailey Reed Kelly Howard Ramos Kim Cox Ward Richardson Watson Chavez Wood James Gray Mendoza Ruiz Hughes Price Alvarez Castillo Sanders Patel Myers Long Ross Foster Jimenez',
    ),
  },
  eu: {
    school: 'Riverside International School',
    logo: 'RS',
    domain: 'riverside',
    timezone: 'Europe/Amsterdam',
    locale: 'en-GB',
    currency: 'EUR',
    dateFormat: 'D MMM YYYY',
    phone: (n) => `+31 20 000 ${n}`,
    streets: ['Prinsengracht', 'Lindenlaan', 'Parkweg', 'Kerkstraat', 'Molenpad'],
    money: { 6500: 580, 2500: 95, 1500: 60, 650: 58 },
    first: { Zara: 'Clara', Ibrahim: 'Leon', Sana: 'Julia', Bilal: 'Marc', Farah: 'Helen', Ayesha: 'Sofie', Adam: 'Adam' },
    last: { Khan: 'Martin', Ahmed: 'Dubois', Naveed: 'Jansen', Siddiqui: 'Visser', Sheikh: 'Novak' },
    firstPool: words(
      'Lucas Emma Louis Mia Noah Lea Finn Anna Elias Sofia Hugo Alice Jules Nina Matteo Giulia Liam Eva Arthur Lina Theo Marie Oskar Ida Emil Elsa Milan Sara Daan Lotte Paul Camille Jonas Freja Mats Ines Luca Chiara Nils Maja Pablo Lucia Anton Zoe Felix Olivia Sven Greta Bruno Alba Rafael Vera Tomas Ella Viktor Nora Marek Hanna Luis Laura Jan Mila Aleks Iris Ruben Celia Enzo Flora Kacper Elena Otto Amelie Dario Livia Sander Noor Mikkel Agnes Andrei Petra Stefan Irene Yannick Tess Gustav Selma Niko Dora',
    ),
    lastPool: words(
      'Bernard Muller Schmidt Rossi Garcia Peeters Nielsen Andersson Kowalski Silva Moreau Weber Ferrari Lopez DeVries Janssens Hansen Johansson Nowak Santos Laurent Fischer Russo Martinez Bakker Maes Jensen Karlsson Wojcik Costa Simon Wagner Esposito Sanchez Meijer Willems Pedersen Nilsson Kaminski Pereira Michel Becker Bianchi Fernandez Mulder Claes Larsen Eriksson Lewandowski Oliveira Leroy Hoffmann Romano Gonzalez Bos Jacobs Andersen Larsson Zielinski Almeida Roux Schulz Colombo Romero Peters Goossens Christensen Olsson Szymanski Ribeiro Fontaine Koch Ricci Navarro Smit Wouters Rasmussen Persson Dabrowski Carvalho Girard Richter Marino Torres Dekker Mertens Madsen Svensson Kozlowski Gomes',
    ),
  },
}

function nameWords(data: SchoolData) {
  const full = [
    ...Object.values(basePersonas),
    ...data.students.map((s) => `${s.firstName} ${s.lastName}`),
    ...data.students.flatMap((s) => s.guardians.map((g) => g.name)),
    ...data.teachers.map((t) => t.name),
    ...data.enquiries.flatMap((e) => [e.parent, e.child]),
  ]
  const first = new Set<string>()
  const last = new Set<string>()
  for (const name of full) {
    const [head, ...rest] = name.replace(/^Dr\.? /, '').split(' ')
    if (head) first.add(head)
    rest.forEach((w) => last.add(w))
  }
  return { first: [...first], last: [...last].filter((w) => !first.has(w)) }
}

export function localize(source: SchoolData, region: Region): SchoolData {
  const base: SchoolData = { ...source, region, personas: basePersonas }
  if (region === 'pk') return base
  const to = SWAPS[region]
  const { first, last } = nameWords(source)
  const map = new Map<string, string>()
  const assign = (list: string[], fixed: Record<string, string>, pool: string[]) => {
    const free = pool.filter((w) => !Object.values(fixed).includes(w))
    let i = 0
    for (const word of list) map.set(word, fixed[word] ?? free[i++ % free.length]!)
  }
  assign(first, to.first, to.firstPool)
  assign(last, { ...to.last }, to.lastPool)

  const lower = new Map([...map].map(([k, v]) => [k.toLowerCase(), v.toLowerCase()]))
  const names = new RegExp(`\\b(${[...map.keys()].join('|')})\\b`, 'g')
  const text = (s: string) => {
    // Addresses carry their own lower-case spelling of names.
    if (s.includes('@')) return s.replace(/[^@.]+/g, (part) => lower.get(part) ?? part).replace(/internationalschool/g, to.domain)
    return s
      .replace(names, (w) => map.get(w) ?? w)
      .replace(/International School/g, to.school)
      .replace(/\b0300 000 0?(\d{3,4})\b/g, (_, n: string) => to.phone(n.padStart(4, '0')))
      .replace(/^IS-/, `${to.logo}-`)
  }
  const walk = (v: unknown): unknown => {
    if (typeof v === 'string') return text(v)
    if (Array.isArray(v)) return v.map(walk)
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]))
    return v
  }
  const data = walk(base) as SchoolData

  data.settings = {
    ...data.settings,
    schoolName: to.school,
    logoText: to.logo,
    timezone: to.timezone,
    locale: to.locale,
    currency: to.currency,
    dateFormat: to.dateFormat,
  }
  data.invoices = data.invoices.map((i) => ({
    ...i,
    amount: to.money[i.amount] ?? i.amount,
    discount: to.money[i.discount] ?? i.discount,
    ...(i.method ? { method: `${REGIONS[region].payMethods[Number(i.number.slice(4)) % 2]} (simulated)` } : {}),
  }))
  data.students = data.students.map((s, i) => ({
    ...s,
    address: s.address ? `${3 + ((i * 7) % 80)} ${to.streets[i % to.streets.length]}` : '',
  }))
  data.enquiries = data.enquiries.map((e) => ({ ...e, language: 'en' }))
  return data
}
