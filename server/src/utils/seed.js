import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { uploadsDir } from '../config/upload.js';
import { Admin } from '../models/Admin.js';
import { Category } from '../models/Category.js';
import { Nominee } from '../models/Nominee.js';
import { Voter } from '../models/Voter.js';
import { Settings } from '../models/Settings.js';
import { generateUniqueVoterCode, normalizeVoterName } from './voterUtils.js';

export async function ensureDefaultAdmin() {
  const existing = await Admin.findOne({
    $or: [{ email: env.adminEmail }, { username: env.adminUsername }],
  });

  if (existing) {
    return existing;
  }

  const passwordHash = await bcrypt.hash(env.adminPassword, 12);
  const admin = await Admin.create({
    username: env.adminUsername,
    email: env.adminEmail,
    passwordHash,
    displayName: 'Grand Awards Admin',
    role: 'admin',
  });

  console.log(`Default admin created (${admin.email} / ${admin.username})`);
  return admin;
}

export async function ensureDefaultSettings() {
  let settings = await Settings.findOne({ key: 'global' });
  if (!settings) {
    settings = await Settings.create({
      key: 'global',
      showPublicResults: false,
      votingOpen: true,
      eventTitle: 'The Grand Gala Awards',
      eventSubtitle:
        'An evening honoring brilliance, charisma, and unforgettable performances. Enter your registered name to cast one official vote per category.',
    });
  }
  return settings;
}

/**
 * Migrates legacy single-category nominees (`category` field) and legacy voters
 * lacking `normalizedName`/`voterCode` to the updated schema.
 */
export async function migrateLegacyRecords() {
  const legacyNominees = await Nominee.collection
    .find({ category: { $exists: true, $ne: null } })
    .toArray();

  for (const doc of legacyNominees) {
    const existingCats = Array.isArray(doc.categories) ? doc.categories : [];
    const merged = existingCats.some((c) => String(c) === String(doc.category))
      ? existingCats
      : [...existingCats, doc.category];

    await Nominee.collection.updateOne(
      { _id: doc._id },
      {
        $set: {
          categories: merged,
          isGlobal: Boolean(doc.isGlobal),
        },
        $unset: { category: '' },
      }
    );
  }

  const legacyVoters = await Voter.collection
    .find({
      $or: [{ normalizedName: { $exists: false } }, { voterCode: { $exists: false } }],
    })
    .toArray();

  for (const doc of legacyVoters) {
    const code = doc.voterCode || (await generateUniqueVoterCode());
    await Voter.collection.updateOne(
      { _id: doc._id },
      {
        $set: {
          normalizedName: doc.normalizedName || normalizeVoterName(doc.name || ''),
          voterCode: code,
          isActive: doc.isActive !== undefined ? Boolean(doc.isActive) : true,
        },
      }
    );
  }
}

function createPortraitSvg(initials, accentColor, bgAccent) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 480" width="400" height="480">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f1218"/>
      <stop offset="60%" stop-color="${bgAccent}"/>
      <stop offset="100%" stop-color="#0a0c10"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f7e29c"/>
      <stop offset="50%" stop-color="${accentColor}"/>
      <stop offset="100%" stop-color="#a87c24"/>
    </linearGradient>
  </defs>
  <rect width="400" height="480" fill="url(#bg)"/>
  <circle cx="200" cy="175" r="84" fill="none" stroke="url(#gold)" stroke-width="2.5" opacity="0.7"/>
  <circle cx="200" cy="175" r="74" fill="#151923"/>
  <path d="M90 420 C90 325 310 325 310 420" fill="#151923" stroke="url(#gold)" stroke-width="2" opacity="0.85"/>
  <text x="200" y="192" text-anchor="middle" font-family="Georgia, serif" font-size="52" font-weight="bold" fill="url(#gold)" letter-spacing="3">${initials}</text>
  <line x1="130" y1="445" x2="270" y2="445" stroke="url(#gold)" stroke-width="1.5" opacity="0.6"/>
</svg>`;
}

const SAMPLE_AWARDS = [
  {
    title: 'Best Student',
    description: 'Recognizing outstanding academic dedication, leadership, and all-round excellence.',
    nominees: [
      {
        fullName: 'Aarav Mehta',
        initials: 'AM',
        description: 'Top honor roll scholar, robotics club lead, and peer mentor across departments.',
        accent: '#d4af37',
        bg: '#1c1810',
      },
      {
        fullName: 'Elena Vance',
        initials: 'EV',
        description: 'Published undergraduate researcher and president of the debate society.',
        accent: '#e5c158',
        bg: '#141923',
      },
      {
        fullName: 'Marcus Chen',
        initials: 'MC',
        description: 'Dean’s list innovator known for leading community tech workshops.',
        accent: '#c89b3c',
        bg: '#191620',
      },
    ],
  },
  {
    title: 'Most Stylish Person',
    description: 'Celebrating effortless elegance, signature fashion sense, and red-carpet presence.',
    nominees: [
      {
        fullName: 'Sophia Laurent',
        initials: 'SL',
        description: 'Effortless monochrome tailoring and timeless gala silhouettes.',
        accent: '#f0cf65',
        bg: '#1e1518',
      },
      {
        fullName: 'Julian Brooks',
        initials: 'JB',
        description: 'Bold modern menswear with sharp vintage accessories.',
        accent: '#d4af37',
        bg: '#121a1e',
      },
      {
        fullName: 'Zara Kapoor',
        initials: 'ZK',
        description: 'Fusion couture trendsetter with unmistakable creative flair.',
        accent: '#e6be53',
        bg: '#1c1722',
      },
    ],
  },
  {
    title: 'Best Performer',
    description: 'Awarded to the artist whose stage presence left the entire audience captivated.',
    nominees: [
      {
        fullName: 'Liam O’Connor',
        initials: 'LO',
        description: 'Acoustic virtuoso delivering unforgettable live vocal arrangements.',
        accent: '#d4af37',
        bg: '#171923',
      },
      {
        fullName: 'Nadia Alvarez',
        initials: 'NA',
        description: 'Contemporary choreographer and powerhouse solo stage performer.',
        accent: '#f0cf65',
        bg: '#201518',
      },
      {
        fullName: 'Devon Sterling',
        initials: 'DS',
        description: 'Theatrical storyteller combining spoken word and live instrumentation.',
        accent: '#c89b3c',
        bg: '#161b18',
      },
    ],
  },
  {
    title: 'Mr. Personality',
    description: 'Honoring warmth, confidence, wit, and genuine magnetic charm.',
    nominees: [
      {
        fullName: 'Rohan Verma',
        initials: 'RV',
        description: 'Always brings contagious optimism and effortless humor to every gathering.',
        accent: '#e5c158',
        bg: '#181612',
      },
      {
        fullName: 'Noah Bennett',
        initials: 'NB',
        description: 'Charismatic host and natural connector who makes everyone feel welcome.',
        accent: '#d4af37',
        bg: '#131922',
      },
    ],
  },
  {
    title: 'Ms. Personality',
    description: 'Honoring grace, wit, confidence, and an inspiring spirit that lights up the room.',
    nominees: [
      {
        fullName: 'Aria Montgomery',
        initials: 'AM',
        description: 'Eloquent speaker admired for kindness, poise, and quick wit.',
        accent: '#f0cf65',
        bg: '#1d161b',
      },
      {
        fullName: 'Maya Lin',
        initials: 'ML',
        description: 'Radiant energy and thoughtful leadership in every campus initiative.',
        accent: '#d4af37',
        bg: '#141a1d',
      },
    ],
  },
  {
    title: 'Best Entertainer',
    description: 'For the crowd-pleaser who turns every moment into pure joy and applause.',
    nominees: [
      {
        fullName: 'Leo Carter',
        initials: 'LC',
        description: 'Stand-up comedy favorite and spontaneous emcee extraordinaire.',
        accent: '#e5c158',
        bg: '#1b1712',
      },
      {
        fullName: 'Chloe Winters',
        initials: 'CW',
        description: 'High-energy DJ and live mashup producer keeping the party alive.',
        accent: '#d4af37',
        bg: '#161421',
      },
    ],
  },
  {
    title: 'Most Friendly Person',
    description: 'Celebrating empathy, approachability, and the person everyone can count on.',
    nominees: [
      {
        fullName: 'Samira Patel',
        initials: 'SP',
        description: 'First to offer help, remember milestones, and celebrate others’ wins.',
        accent: '#f0cf65',
        bg: '#151b18',
      },
      {
        fullName: 'Oliver Grant',
        initials: 'OG',
        description: 'Warmhearted teammate known for genuine encouragement and open ears.',
        accent: '#d4af37',
        bg: '#191713',
      },
    ],
  },
];

const SAMPLE_VOTERS = [
  { name: 'Jordan Taylor', voterCode: 'GP-1001' },
  { name: 'Maya Lin', voterCode: 'GP-1002' },
  { name: 'Alex Morgan', voterCode: 'GP-1003' },
  { name: 'Naveen Kumar', voterCode: 'GP-1004' },
  { name: 'Priya Sharma', voterCode: 'GP-1005' },
];

export async function seedSampleAwards() {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const existingCategories = await Category.countDocuments();
  if (existingCategories === 0) {
    for (let idx = 0; idx < SAMPLE_AWARDS.length; idx += 1) {
      const item = SAMPLE_AWARDS[idx];
      const category = await Category.create({
        title: item.title,
        description: item.description,
        displayOrder: idx + 1,
      });

      for (const nom of item.nominees) {
        const slug = `${category._id}-${nom.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`;
        const svgContent = createPortraitSvg(nom.initials, nom.accent, nom.bg);
        await fs.promises.writeFile(path.join(uploadsDir, slug), svgContent, 'utf8');

        await Nominee.create({
          fullName: nom.fullName,
          isGlobal: false,
          categories: [category._id],
          description: nom.description,
          photoUrl: `/uploads/nominees/${slug}`,
          photoPublicId: slug,
        });
      }
    }
    console.log(`Seeded ${SAMPLE_AWARDS.length} award categories and sample nominees.`);
  } else {
    console.log('Categories already exist; skipping sample awards seed.');
  }

  const existingVoters = await Voter.countDocuments();
  if (existingVoters === 0) {
    for (const v of SAMPLE_VOTERS) {
      await Voter.create({
        name: v.name,
        normalizedName: normalizeVoterName(v.name),
        voterCode: v.voterCode,
        isActive: true,
        sessionKey: crypto.randomUUID(),
      });
    }
    console.log(`Seeded ${SAMPLE_VOTERS.length} sample eligible voters.`);
  }
}

const currentFilePath = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === currentFilePath) {
  (async () => {
    try {
      await connectDB();
      await ensureDefaultAdmin();
      await ensureDefaultSettings();
      await migrateLegacyRecords();
      await seedSampleAwards();
      console.log('Database seed complete.');
      process.exit(0);
    } catch (err) {
      console.error('Seed error:', err);
      process.exit(1);
    }
  })();
}
