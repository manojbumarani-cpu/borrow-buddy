
require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const { Product } = require('./models/Product');
const cloudinary = require('./config/cloudinary');

const products = [
  // Electronics
  ['Laptop', 'Electronics', 350, 2000, 'Portable laptop for coding and assignments.'],
  ['Power Bank', 'Electronics', 30, 200, 'Portable 10000mAh charging device.'],
  ['Wireless Headphones', 'Electronics', 50, 300, 'Wireless headphones for study sessions.'],
  ['Bluetooth Speaker', 'Electronics', 80, 500, 'Portable speaker for campus events.'],
  ['Tablet', 'Electronics', 200, 1500, 'Tablet for reading and taking notes.'],
  ['Wireless Keyboard', 'Electronics', 30, 200, 'Compact wireless keyboard.'],

  // Books & Notes
  ['Python Programming Book', 'Books & Notes', 15, 100, 'Python programming reference book.'],
  ['Java Programming Book', 'Books & Notes', 15, 100, 'Java programming and OOP reference.'],
  ['DSA Textbook', 'Books & Notes', 20, 150, 'Data structures and algorithms textbook.'],
  ['Computer Networks Book', 'Books & Notes', 15, 100, 'Networking concepts and protocols.'],
  ['DBMS Textbook', 'Books & Notes', 15, 100, 'Database management and SQL concepts.'],

  // Lab & Engineering
  ['Arduino Starter Kit', 'Lab & Engineering', 60, 300, 'Arduino board with electronic components.'],
  ['Engineering Drawing Kit', 'Lab & Engineering', 30, 150, 'Drawing instruments for engineering students.'],
  ['Lab Coat', 'Lab & Engineering', 25, 100, 'White laboratory coat.'],
  ['Digital Multimeter', 'Lab & Engineering', 40, 250, 'Digital electrical measurement instrument.'],
  ['Breadboard Kit', 'Lab & Engineering', 20, 100, 'Breadboard with jumper wires.'],

  // Sports & Fitness
  ['Cricket Bat', 'Sports & Fitness', 50, 300, 'Cricket bat for campus matches.'],
  ['Football', 'Sports & Fitness', 40, 200, 'Standard football for outdoor games.'],
  ['Badminton Racket', 'Sports & Fitness', 40, 200, 'Lightweight badminton racket.'],
  ['Basketball', 'Sports & Fitness', 40, 200, 'Basketball for practice and matches.'],
  ['Volleyball', 'Sports & Fitness', 30, 150, 'Volleyball for campus sports.'],

  // Musical Instruments
  ['Acoustic Guitar', 'Musical Instruments', 100, 500, 'Six-string acoustic guitar.'],
  ['Musical Keyboard', 'Musical Instruments', 120, 800, 'Electronic keyboard for music practice.'],

  // Photography
  ['DSLR Camera', 'Photography', 300, 2000, 'Digital camera for photography projects.'],
  ['Camera Tripod', 'Photography', 50, 300, 'Adjustable camera tripod.'],
  ['Ring Light', 'Photography', 60, 300, 'LED ring light for photography and videos.'],

  // Dorm & Daily Needs
  ['Mini Projector', 'Dorm & Daily Needs', 150, 800, 'Portable projector for presentations.'],
  ['Umbrella', 'Dorm & Daily Needs', 10, 50, 'Compact umbrella for rainy days.'],
  ['Travel Backpack', 'Dorm & Daily Needs', 40, 200, 'Backpack for college and travel.'],

  // Other
  ['Bicycle', 'Other', 100, 500, 'Bicycle for campus transportation.'],
];

const categoryStyles = {
  'Electronics': ['#1d4ed8', 'TECH'],
  'Books & Notes': ['#047857', 'BOOKS'],
  'Lab & Engineering': ['#4338ca', 'LAB'],
  'Sports & Fitness': ['#be123c', 'SPORTS'],
  'Musical Instruments': ['#b45309', 'MUSIC'],
  'Photography': ['#0f766e', 'PHOTO'],
  'Dorm & Daily Needs': ['#6d28d9', 'DAILY'],
  'Other': ['#475569', 'OTHER'],
};

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function uploadProductImage(title, category, ownerId) {
  const [color, label] = categoryStyles[category];

  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg"
         width="800" height="540">
      <rect width="800" height="540" fill="${color}"/>
      <circle cx="700" cy="80" r="160"
              fill="white" opacity="0.08"/>
      <circle cx="80" cy="500" r="140"
              fill="white" opacity="0.08"/>
      <rect x="250" y="100" width="300" height="190"
            rx="30" fill="white" opacity="0.15"/>
      <text x="400" y="210" font-size="54"
            font-family="Arial" fill="white"
            text-anchor="middle" font-weight="bold">
        ${label}
      </text>
      <text x="400" y="360" font-size="32"
            font-family="Arial" fill="white"
            text-anchor="middle" font-weight="bold">
        ${escapeXml(title)}
      </text>
      <text x="400" y="410" font-size="22"
            font-family="Arial" fill="white"
            text-anchor="middle">
        BorrowBuddy - Demo Product
      </text>
    </svg>`;

  const imageData =
    'data:image/svg+xml;base64,' +
    Buffer.from(svg).toString('base64');

  const result = await cloudinary.uploader.upload(imageData, {
    folder: `borrowbuddy/demo-products/${ownerId}`,
    public_id: slug,
    resource_type: 'image',
    format: 'png',
    overwrite: false,
  });

  return result.secure_url;
}

async function seedProducts() {
  const apply = process.argv.includes('--apply');
  const ownerEmail = process.env.SEED_OWNER_EMAIL;

  if (!ownerEmail) {
    throw new Error('SEED_OWNER_EMAIL is required.');
  }

  await connectDB();

  console.log('Database:', mongoose.connection.name);
  console.log('Mode:', apply ? 'INSERT' : 'DRY RUN');

  const owner = await User.findOne({
    email: ownerEmail.trim().toLowerCase(),
    isActive: true,
    role: 'user',
  });

  if (!owner) {
    throw new Error('Active owner account not found.');
  }

  console.log('Owner:', owner.name);

  if (apply) {
    const required = [
      'CLOUDINARY_CLOUD_NAME',
      'CLOUDINARY_API_KEY',
      'CLOUDINARY_API_SECRET',
    ];

    if (required.some(key => !process.env[key])) {
      throw new Error('Cloudinary credentials are missing.');
    }

    if (process.env.SEED_CONFIRM_DB !== mongoose.connection.name) {
      throw new Error('Database confirmation does not match.');
    }
  }

  let added = 0;
  let skipped = 0;
  let planned = 0;

  for (const [name, category, rate, deposit, description] of products) {
    const title = `[DEMO] ${name}`;

    const exists = await Product.exists({
      owner: owner._id,
      title,
    });

    if (exists) {
      console.log('SKIPPED:', title);
      skipped++;
      continue;
    }

    if (!apply) {
      console.log(`PREVIEW: ${title} - INR ${rate}/day`);
      planned++;
      continue;
    }

    const imageUrl = await uploadProductImage(
      name, category, owner._id.toString()
    );

    await Product.create({
      title,
      description: `Demonstration listing only. Not available for actual rental. ${description}`,
      category,
      condition: 'Good',
      dailyRate: rate,
      depositAmount: deposit,
      campusLocation: 'Demo Campus Pickup',
      imageUrl,
      owner: owner._id,
      isDemo: true,
isAvailable: false,
      isApproved: true,
      averageRating: 0,
      reviewCount: 0,
      rentalCount: 0,
    });

    console.log('ADDED:', title);
    added++;
  }

  console.log('\n========== SUMMARY ==========');
  console.log('Products planned:', planned);
  console.log('Products added:', added);
  console.log('Duplicates skipped:', skipped);
  console.log('Existing records deleted: 0');
  console.log('=============================');
}

seedProducts()
  .catch(error => {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
