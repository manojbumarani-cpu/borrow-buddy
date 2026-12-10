require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const { Product } = require('./models/Product');
const { Rental } = require('./models/Rental');
const Review = require('./models/Review');
const { syncProductRating } = require('./controllers/reviewController');

const uploadsDir = path.join(__dirname, 'uploads');

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function createSeedSvg(filename, bgStart, bgEnd, emoji, label, categoryTag) {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  const safeLabel = escapeXml(label);
  const safeCategory = escapeXml(categoryTag);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="540" viewBox="0 0 800 540">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bgStart}" />
      <stop offset="100%" stop-color="${bgEnd}" />
    </linearGradient>
  </defs>
  <rect width="800" height="540" fill="url(#g)" rx="24"/>
  <circle cx="680" cy="95" r="120" fill="rgba(255,255,255,0.12)"/>
  <circle cx="110" cy="460" r="140" fill="rgba(255,255,255,0.08)"/>
  <rect x="275" y="125" width="250" height="190" rx="28" fill="rgba(255,255,255,0.18)"/>
  <text x="400" y="245" font-size="96" text-anchor="middle" font-family="Segoe UI Emoji, Apple Color Emoji, sans-serif">${emoji}</text>
  <text x="400" y="385" font-size="30" font-weight="700" fill="#ffffff" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif">${safeLabel}</text>
  <text x="400" y="425" font-size="18" font-weight="500" fill="rgba(255,255,255,0.85)" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif">${safeCategory}</text>
</svg>`;
  fs.writeFileSync(path.join(uploadsDir, filename), svg, 'utf8');
  return `/uploads/${filename}`;
}

async function seed() {
  try {
    await connectDB();
    console.log('Connected to MongoDB for seeding...');

    await Promise.all([
      User.deleteMany({}),
      Product.deleteMany({}),
      Rental.deleteMany({}),
      Review.deleteMany({}),
    ]);

    const [admin, aarav, priya, rohan] = await User.create([
      {
        name: 'Campus Admin',
        email: 'admin@campus.edu',
        password: 'Admin@123',
        studentId: 'ADM-001',
        department: 'Student Affairs',
        phone: '9800000001',
        campusLocation: 'Admin Block, Room 102',
        role: 'admin',
        avatarColor: '#7c3aed',
      },
      {
        name: 'Aarav Sharma',
        email: 'aarav@campus.edu',
        password: 'Student@123',
        studentId: 'CS-2024-104',
        department: 'Computer Science',
        phone: '9876543210',
        campusLocation: 'Hostel Block B, Room 214',
        role: 'user',
        avatarColor: '#2563eb',
      },
      {
        name: 'Priya Nair',
        email: 'priya@campus.edu',
        password: 'Student@123',
        studentId: 'EC-2023-048',
        department: 'Electronics & Comm.',
        phone: '9876543211',
        campusLocation: 'Central Library Courtyard',
        role: 'user',
        avatarColor: '#059669',
      },
      {
        name: 'Rohan Verma',
        email: 'rohan@campus.edu',
        password: 'Student@123',
        studentId: 'ME-2024-077',
        department: 'Mechanical Engineering',
        phone: '9876543212',
        campusLocation: 'Hostel Block D, Room 108',
        role: 'user',
        avatarColor: '#d97706',
      },
    ]);

    const itemSpecs = [
      {
        title: 'Casio fx-CG50 Graphing Calculator',
        description:
          'Color graphing calculator approved for engineering & calculus exams. Includes USB cable and protective slide cover.',
        category: 'Electronics',
        condition: 'Like New',
        dailyRate: 40,
        depositAmount: 300,
        campusLocation: 'Central Library Entrance',
        owner: aarav._id,
        svg: ['seed-calc.svg', '#1d4ed8', '#3b82f6', '🧮', 'Graphing Calculator', 'Electronics'],
      },
      {
        title: 'Canon EOS 1500D DSLR + 18-55mm Lens',
        description:
          'Great for campus fests, club coverage, and project documentation. Comes with 32GB SD card, battery, and padded carry bag.',
        category: 'Photography',
        condition: 'Like New',
        dailyRate: 250,
        depositAmount: 1000,
        campusLocation: 'Media Club Room, Student Center',
        owner: priya._id,
        svg: ['seed-camera.svg', '#0f766e', '#14b8a6', '📷', 'Canon EOS DSLR Kit', 'Photography'],
      },
      {
        title: 'Arduino Uno & Sensor Starter Kit',
        description:
          'Complete microcontroller kit with breadboard, jumper wires, ultrasonic sensor, DHT11, and servo motor for mini-projects.',
        category: 'Lab & Engineering',
        condition: 'Good',
        dailyRate: 30,
        depositAmount: 200,
        campusLocation: 'ECE Lab Corridor',
        owner: priya._id,
        svg: ['seed-arduino.svg', '#0369a1', '#0ea5e9', '🔌', 'Arduino Starter Kit', 'Lab & Engineering'],
      },
      {
        title: 'CLRS Algorithms + OS Textbook Bundle',
        description:
          'Clean hardcover editions of Introduction to Algorithms and Operating System Concepts. Free to borrow for exam prep!',
        category: 'Books & Notes',
        condition: 'Good',
        dailyRate: 0,
        depositAmount: 0,
        campusLocation: 'Hostel Block B, Room 214',
        owner: aarav._id,
        svg: ['seed-books.svg', '#047857', '#10b981', '📚', 'CS Core Textbooks', 'Free Campus Share'],
      },
      {
        title: 'Yamaha F310 Acoustic Guitar',
        description:
          'Well-tuned 6-string acoustic guitar with gig bag, capo, and extra picks. Ideal for jam sessions or cultural night practice.',
        category: 'Musical Instruments',
        condition: 'Like New',
        dailyRate: 80,
        depositAmount: 500,
        campusLocation: 'Music Room / Hostel D',
        owner: rohan._id,
        svg: ['seed-guitar.svg', '#b45309', '#f59e0b', '🎸', 'Acoustic Guitar', 'Musical Instruments'],
      },
      {
        title: 'Yonex Badminton Rackets (Pair + Shuttle)',
        description:
          'Two lightweight graphite rackets with carry cover and 3 feather shuttles. Borrow for evening matches at the indoor court.',
        category: 'Sports & Fitness',
        condition: 'Good',
        dailyRate: 25,
        depositAmount: 150,
        campusLocation: 'Sports Complex Gate',
        owner: rohan._id,
        svg: ['seed-badminton.svg', '#be123c', '#f43f5e', '🏸', 'Badminton Set', 'Sports & Fitness'],
      },
      {
        title: 'White Chemistry Lab Coat (Size M) + Goggles',
        description:
          'Freshly washed cotton lab coat and safety goggles. Free to share for students with occasional lab sessions.',
        category: 'Lab & Engineering',
        condition: 'Like New',
        dailyRate: 0,
        depositAmount: 0,
        campusLocation: 'Science Block Porch',
        owner: priya._id,
        svg: ['seed-labcoat.svg', '#4338ca', '#6366f1', '🥼', 'Lab Coat & Goggles', 'Free Campus Share'],
      },
      {
        title: 'Mini Portable Study Projector (1080p)',
        description:
          'Compact LED projector with HDMI cable for club movie nights or group presentation rehearsals in seminar rooms.',
        category: 'Dorm & Daily Needs',
        condition: 'Good',
        dailyRate: 120,
        depositAmount: 500,
        campusLocation: 'Hostel Block B Common Room',
        owner: aarav._id,
        svg: ['seed-projector.svg', '#6d28d9', '#8b5cf6', '📽️', 'Mini HD Projector', 'Dorm & Daily Needs'],
      },
    ];

    const products = [];
    for (const spec of itemSpecs) {
      const imageUrl = createSeedSvg(...spec.svg);
      const created = await Product.create({
        title: spec.title,
        description: spec.description,
        category: spec.category,
        condition: spec.condition,
        dailyRate: spec.dailyRate,
        depositAmount: spec.depositAmount,
        campusLocation: spec.campusLocation,
        imageUrl,
        owner: spec.owner,
        isAvailable: true,
        isApproved: true,
      });
      products.push(created);
    }

    const now = new Date();
    const dayMs = 86400000;

    // Create sample rentals across lifecycle states
    await Rental.create([
      {
        product: products[0]._id,
        renter: rohan._id,
        owner: aarav._id,
        startDate: new Date(now.getTime() - 10 * dayMs),
        endDate: new Date(now.getTime() - 8 * dayMs),
        totalDays: 3,
        estimatedTotal: 120,
        pickupLocation: 'Central Library Entrance',
        notes: 'Need it for Engineering Math mid-sem exam.',
        status: 'returned',
        approvedAt: new Date(now.getTime() - 11 * dayMs),
        pickedUpAt: new Date(now.getTime() - 10 * dayMs),
        returnedAt: new Date(now.getTime() - 8 * dayMs),
        returnConditionNotes: 'Returned on time in perfect condition.',
      },
      {
        product: products[1]._id,
        renter: aarav._id,
        owner: priya._id,
        startDate: new Date(now.getTime() + 2 * dayMs),
        endDate: new Date(now.getTime() + 3 * dayMs),
        totalDays: 2,
        estimatedTotal: 500,
        pickupLocation: 'Media Club Room',
        notes: 'Covering robotics club showcase.',
        status: 'pending',
      },
      {
        product: products[4]._id,
        renter: priya._id,
        owner: rohan._id,
        startDate: new Date(now.getTime() + 5 * dayMs),
        endDate: new Date(now.getTime() + 6 * dayMs),
        totalDays: 2,
        estimatedTotal: 160,
        pickupLocation: 'Music Room / Hostel D',
        notes: 'Practice for freshers night.',
        status: 'approved',
        approvedAt: now,
      },
    ]);

    await Product.findByIdAndUpdate(products[0]._id, { rentalCount: 1 });

    // Create sample reviews
    await Review.create([
      {
        product: products[0]._id,
        reviewer: rohan._id,
        rating: 5,
        comment: 'Super clean calculator, battery was full and pickup at the library was quick!',
      },
      {
        product: products[0]._id,
        reviewer: priya._id,
        rating: 4,
        comment: 'Worked great for my Signals exam. Very helpful owner.',
      },
      {
        product: products[3]._id,
        reviewer: priya._id,
        rating: 5,
        comment: 'Awesome free share! Saved me from buying expensive textbooks for one semester.',
      },
      {
        product: products[4]._id,
        reviewer: aarav._id,
        rating: 5,
        comment: 'Stays in tune really well and includes a gig bag.',
      },
    ]);

    for (const product of products) {
      await syncProductRating(product._id);
    }

    console.log('Seed completed successfully!');
    console.log('Demo Accounts:');
    console.log('  Admin:   admin@campus.edu / Admin@123');
    console.log('  Student: aarav@campus.edu / Student@123');
    console.log('  Student: priya@campus.edu / Student@123');
    console.log('  Student: rohan@campus.edu / Student@123');
    await mongoose.connection.close();
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
}

seed();
