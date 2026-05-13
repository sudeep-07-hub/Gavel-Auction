const express = require('express');
const User = require('../models/User');
const Auction = require('../models/Auction');
const Bid = require('../models/Bid');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/users/me (auth required)
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select('email role createdAt')
      .lean();

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    let stats = {};

    if (user.role === 'buyer') {
      const [totalBids, auctionsWon] = await Promise.all([
        Bid.countDocuments({ userId: req.user.id }),
        Auction.countDocuments({ winner: req.user.id, status: 'closed' }),
      ]);

      // Sum of currentBid from auctions this user won
      const spentAgg = await Auction.aggregate([
        { $match: { winner: user._id, status: 'closed' } },
        { $group: { _id: null, total: { $sum: '$currentBid' } } },
      ]);

      stats = {
        totalBids,
        auctionsWon,
        totalSpent: spentAgg.length > 0 ? spentAgg[0].total : 0,
      };
    } else if (user.role === 'seller') {
      const [totalListings, activeListings] = await Promise.all([
        Auction.countDocuments({ seller: req.user.id }),
        Auction.countDocuments({ seller: req.user.id, status: 'active' }),
      ]);

      const revenueAgg = await Auction.aggregate([
        { $match: { seller: user._id, status: 'closed' } },
        { $group: { _id: null, total: { $sum: '$currentBid' } } },
      ]);

      stats = {
        totalListings,
        activeListings,
        totalRevenue: revenueAgg.length > 0 ? revenueAgg[0].total : 0,
      };
    }

    res.json({ ...user, stats });
  } catch (error) {
    console.error('Fetch user profile error:', error);
    res.status(500).json({ error: 'Server error while fetching profile' });
  }
});

// PATCH /api/users/me (auth required)
router.patch('/me', auth, async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email' });
    }

    // Check if email is already taken by another user
    const existing = await User.findOne({
      email: email.toLowerCase().trim(),
      _id: { $ne: req.user.id },
    });

    if (existing) {
      return res.status(409).json({ error: 'Email is already in use by another account' });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { email: email.toLowerCase().trim() },
      { new: true, runValidators: true }
    ).select('email role');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ email: user.email, role: user.role });
  } catch (error) {
    console.error('Update user profile error:', error);
    res.status(500).json({ error: 'Server error while updating profile' });
  }
});

module.exports = router;
