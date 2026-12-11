
require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');
const mongoose = require('mongoose');
const { Product } = require('./models/Product');
const User = require('./models/User');
const cloudinary = require('./config/cloudinary');

async function updateDemoImages() {
  const apply = process.argv.includes('--apply');

  // Explicit local database connection
  await mongoose.connect(
    'mongodb://127.0.0.1:27017/borrowbuddy'
  );

  console.log('Database:', mongoose.connection.name);
  console.log('Mode:', apply ? 'UPDATE' : 'DRY RUN');

  const owner = await User.findOne({
    email: 'varun123@gmail.com',
  });

  if (!owner) {
    throw new Error('Local owner account not found.');
  }

  const products = await Product.find({
    owner: owner._id,
    isDemo: true,
    isAvailable: false,
    title: /^\[DEMO\]/i,
  });

  console.log('Demo products found:', products.length);

  if (products.length !== 30) {
    throw new Error('Expected exactly 30 demo products.');
  }

  const imageFolder = path.join(__dirname, 'demo-images');

  const jobs = products.map(product => {
    const slug = product.title
      .replace(/^\[DEMO\]\s*/i, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');

    return {
      product,
      slug,
      filePath: path.join(imageFolder, `${slug}.jpg`),
    };
  });

  // Verify every image before making changes
  const missing = jobs.filter(
    job => !fs.existsSync(job.filePath)
  );

  if (missing.length > 0) {
    missing.forEach(job => {
      console.log('MISSING:', job.filePath);
    });

    throw new Error('Required images are missing.');
  }

  if (apply) {
    const required = [
      'CLOUDINARY_CLOUD_NAME',
      'CLOUDINARY_API_KEY',
      'CLOUDINARY_API_SECRET',
    ];

    if (required.some(key => !process.env[key])) {
      throw new Error('Cloudinary credentials are missing.');
    }
  }

  let updated = 0;
  let planned = 0;

  for (const { product, slug, filePath } of jobs) {
    if (!apply) {
      console.log('PREVIEW:', product.title, '->', `${slug}.jpg`);
      planned++;
      continue;
    }

    const result = await cloudinary.uploader.upload(filePath, {
      folder: `borrowbuddy/demo-photos/${owner._id}`,
      public_id: slug,
      resource_type: 'image',
      overwrite: true,
      invalidate: true,
    });

    await Product.updateOne(
      {
        _id: product._id,
        isDemo: true,
        isAvailable: false,
      },
      {
        $set: {
          imageUrl: result.secure_url,
        },
      }
    );

    console.log('UPDATED:', product.title);
    updated++;
  }

  console.log('\n========== SUMMARY ==========');
  console.log('Images planned:', planned);
  console.log('Products updated:', updated);
  console.log('Products created: 0');
  console.log('Products deleted: 0');
  console.log('=============================');
}

updateDemoImages()
  .catch(error => {
    console.error('Update failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
