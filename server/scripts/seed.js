/**
 * seed.js — Populate MongoDB with realistic demo data.
 *
 * Usage:
 *   cd server
 *   node scripts/seed.js          (or npm run seed)
 *
 * WARNING: This script CLEARS all existing data before seeding.
 */

require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Auction = require('../models/Auction');
const Bid = require('../models/Bid');
const Notification = require('../models/Notification');

const SALT_ROUNDS = 12;
const PASSWORD = 'Gavel@123';

const hours = (h) => new Date(Date.now() + h * 60 * 60 * 1000);
const seconds = (s) => new Date(Date.now() + s * 1000);

async function seed() {
  try {
    // ── Connect ────────────────────────────────────────────
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      tls: true,
      tlsAllowInvalidCertificates: true,
    });
    console.log('✓ Connected to MongoDB');

    // ── 1. Clear existing data ─────────────────────────────
    await Promise.all([
      User.deleteMany({}),
      Auction.deleteMany({}),
      Bid.deleteMany({}),
      Notification.deleteMany({}),
    ]);
    console.log('✓ Cleared existing data');

    // ── 2. Create users ────────────────────────────────────
    // The User model's pre-save hook automatically hashes passwordHash
    // when isModified('passwordHash') is true, so we pass the raw password.
    const [seller, buyer1, buyer2] = await User.create([
      { email: 'seller@gavel.dev', passwordHash: PASSWORD, role: 'seller' },
      { email: 'buyer1@gavel.dev', passwordHash: PASSWORD, role: 'buyer' },
      { email: 'buyer2@gavel.dev', passwordHash: PASSWORD, role: 'buyer' },
    ]);
    console.log('✓ Created 3 users (seller, buyer1, buyer2)');

    // ── 3. Create 5 auctions ──────────────────────────────
    const auctionData = [
      {
        title: 'Vintage Rolex Datejust 1972',
        description:
          'An exquisite Vintage Rolex Datejust from 1972 in remarkable condition. Features the iconic fluted bezel, champagne dial with baton hour markers, and the original Jubilee bracelet. The movement has been recently serviced and keeps time to within COSC specifications. A true collector\'s timepiece that tells a story.',
        startPrice: 85000,
        currentBid: 85000,
        endTime: hours(72),
        status: 'active',
        seller: seller._id,
        imageUrl: 'https://images.unsplash.com/photo-1587836374828-4dbafa94cf0e?w=800',
      },
      {
        title: "First Edition 'Dune' by Frank Herbert",
        description:
          'A first edition, first printing of Frank Herbert\'s science fiction masterpiece "Dune", published by Chilton Books in 1965. The dust jacket is in VG+ condition with only minor shelf wear. The book itself is near fine with a tight binding and clean interior pages. Includes the original price of $5.95 on the front flap.',
        startPrice: 12000,
        currentBid: 12000,
        endTime: hours(48),
        status: 'active',
        seller: seller._id,
        imageUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=800',
      },
      {
        title: 'Apple-1 Computer Replica (Hand-built)',
        description:
          'A meticulously hand-built replica of the Apple-1 computer, featuring an authentic period-correct PCB layout, original-spec components, and a hand-soldered build. Comes with a custom walnut wood case inspired by the Byte Shop originals. Fully functional and capable of running Apple-1 BASIC from cassette. Includes a certificate of craftsmanship.',
        startPrice: 250000,
        currentBid: 250000,
        endTime: hours(24),
        status: 'active',
        seller: seller._id,
        imageUrl: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800',
      },
      {
        title: 'Signed Ravi Shankar Sitar',
        description:
          'A concert-grade sitar personally signed by the legendary Pandit Ravi Shankar during his 1997 European tour. The instrument is a Hemen & Co. professional model with a double-gourd toomba, 20 strings, and intricately carved teak neck. Accompanied by a letter of authenticity from the Shankar estate and archival photographs of the signing.',
        startPrice: 175000,
        currentBid: 175000,
        endTime: hours(12),
        status: 'active',
        seller: seller._id,
        imageUrl: 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=800',
      },
      {
        title: 'Antique Kashmiri Pashmina Shawl c.1920',
        description:
          'An authentic Kashmiri Pashmina shawl dating to approximately 1920, featuring traditional Kani weave with intricate paisley (boteh) motifs in rich madder, indigo, and saffron dyes. The ultra-fine weave is a testament to the extraordinary skill of early 20th-century Kashmiri artisans. Provenance traced through a private British colonial collection.',
        startPrice: 8000,
        currentBid: 8000,
        endTime: seconds(30), // closes almost immediately — useful for testing cron
        status: 'active',
        seller: seller._id,
        imageUrl: 'https://images.unsplash.com/photo-1601924582970-9238bcb495d9?w=800',
      },
    ];

    const auctions = await Auction.create(auctionData);
    console.log('✓ Created 5 auctions');

    // ── 4. Place bids on auctions 1–4 ─────────────────────
    const bidOps = [
      // buyer1 bids startPrice + 5000 on auction 1 & 3
      { auctionId: auctions[0]._id, userId: buyer1._id, amount: 85000 + 5000 },
      { auctionId: auctions[2]._id, userId: buyer1._id, amount: 250000 + 5000 },
      // buyer2 outbids buyer1 on auction 1 & 3
      { auctionId: auctions[0]._id, userId: buyer2._id, amount: 85000 + 10000 },
      { auctionId: auctions[2]._id, userId: buyer2._id, amount: 250000 + 10000 },
      // buyer1 bids startPrice + 2000 on auction 2 & 4
      { auctionId: auctions[1]._id, userId: buyer1._id, amount: 12000 + 2000 },
      { auctionId: auctions[3]._id, userId: buyer1._id, amount: 175000 + 2000 },
    ];

    await Bid.create(bidOps);
    console.log('✓ Placed 6 bids across auctions 1–4');

    // Update currentBid on each auction to its highest bid
    await Auction.findByIdAndUpdate(auctions[0]._id, { currentBid: 95000 });   // buyer2 highest
    await Auction.findByIdAndUpdate(auctions[1]._id, { currentBid: 14000 });   // buyer1 highest
    await Auction.findByIdAndUpdate(auctions[2]._id, { currentBid: 260000 });  // buyer2 highest
    await Auction.findByIdAndUpdate(auctions[3]._id, { currentBid: 177000 });  // buyer1 highest
    console.log('✓ Updated currentBid on auctions 1–4');

    // ── 5. Create outbid notifications for buyer1 ─────────
    await Notification.create([
      {
        userId: buyer1._id,
        type: 'outbid',
        message: `You were outbid on "Vintage Rolex Datejust 1972". New bid: $95,000.`,
      },
      {
        userId: buyer1._id,
        type: 'outbid',
        message: `You were outbid on "Apple-1 Computer Replica (Hand-built)". New bid: $260,000.`,
      },
    ]);
    console.log('✓ Created 2 outbid notifications for buyer1');

    // ── Done ──────────────────────────────────────────────
    console.log('\n✓ Seed complete');
    console.log('  Credentials for all users:  Gavel@123');
    console.log('  seller@gavel.dev  (seller)');
    console.log('  buyer1@gavel.dev  (buyer)');
    console.log('  buyer2@gavel.dev  (buyer)\n');

    process.exit(0);
  } catch (error) {
    console.error('✗ Seed failed:', error.message);
    process.exit(1);
  }
}

seed();
