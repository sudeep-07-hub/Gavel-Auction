const express = require('express');
const Auction = require('../models/Auction');
const Bid = require('../models/Bid');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/auctions (public)
router.get('/', async (req, res) => {
  try {
    const auctions = await Auction.find({ status: 'active' })
      .sort({ endTime: 1 })
      .populate('seller', 'email')
      .select('currentBid endTime title imageUrl startPrice _id seller')
      .lean();

    res.json(auctions);
  } catch (error) {
    console.error('Fetch auctions error:', error);
    res.status(500).json({ error: 'Server error while fetching auctions' });
  }
});

// GET /api/auctions/my-listings (auth required, seller only)
// NOTE: This route MUST be defined before /:id to avoid "my-listings" being parsed as an ObjectId.
router.get('/my-listings', auth, async (req, res) => {
  try {
    if (req.user.role !== 'seller' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only sellers can view their listings' });
    }

    const auctions = await Auction.find({ seller: req.user.id })
      .sort({ createdAt: -1 })
      .populate('winner', 'email')
      .lean();

    res.json(auctions);
  } catch (error) {
    console.error('Fetch my listings error:', error);
    res.status(500).json({ error: 'Server error while fetching your listings' });
  }
});

// GET /api/auctions/:id (public)
router.get('/:id', async (req, res) => {
  try {
    const auction = await Auction.findById(req.params.id)
      .populate('seller', 'email')
      .populate('winner', 'email')
      .lean();

    if (!auction) {
      return res.status(404).json({ error: 'Auction not found' });
    }

    const bids = await Bid.find({ auctionId: req.params.id })
      .sort({ amount: -1 })
      .limit(10)
      .populate('userId', 'email')
      .lean();

    res.json({ auction, bids });
  } catch (error) {
    console.error('Fetch auction details error:', error);
    if (error.name === 'CastError') {
      return res.status(404).json({ error: 'Auction not found' });
    }
    res.status(500).json({ error: 'Server error while fetching auction details' });
  }
});

// POST /api/auctions (auth required, role: seller)
router.post('/', auth, async (req, res) => {
  try {
    if (req.user.role !== 'seller') {
      return res.status(403).json({ error: 'Only sellers can create auctions' });
    }

    const { title, description, imageUrl, startPrice, endTime } = req.body;

    if (!title || !description || startPrice === undefined || !endTime) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (startPrice <= 0) {
      return res.status(400).json({ error: 'Start price must be greater than 0' });
    }

    const end = new Date(endTime);
    if (end <= new Date()) {
      return res.status(400).json({ error: 'End time must be in the future' });
    }

    const auction = await Auction.create({
      title,
      description,
      imageUrl,
      startPrice,
      currentBid: startPrice,
      endTime: end,
      seller: req.user.id,
      status: 'active',
    });

    res.status(201).json(auction);
  } catch (error) {
    console.error('Create auction error:', error);
    res.status(500).json({ error: 'Server error while creating auction' });
  }
});

// PATCH /api/auctions/:id (auth required, must be seller of this auction)
router.patch('/:id', auth, async (req, res) => {
  try {
    const auction = await Auction.findById(req.params.id);

    if (!auction) {
      return res.status(404).json({ error: 'Auction not found' });
    }

    if (auction.seller.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to update this auction' });
    }

    if (auction.status !== 'active') {
      return res.status(400).json({ error: 'Cannot update a closed auction' });
    }

    const { title, description, endTime, imageUrl } = req.body;

    if (title) auction.title = title;
    if (description) auction.description = description;
    if (imageUrl) auction.imageUrl = imageUrl;
    if (endTime) {
      const end = new Date(endTime);
      if (end <= new Date()) {
        return res.status(400).json({ error: 'End time must be in the future' });
      }
      auction.endTime = end;
    }

    await auction.save();
    res.json(auction);
  } catch (error) {
    console.error('Update auction error:', error);
    if (error.name === 'CastError') {
      return res.status(404).json({ error: 'Auction not found' });
    }
    res.status(500).json({ error: 'Server error while updating auction' });
  }
});

// DELETE /api/auctions/:id (auth required, must be seller or admin)
router.delete('/:id', auth, async (req, res) => {
  try {
    const auction = await Auction.findById(req.params.id);

    if (!auction) {
      return res.status(404).json({ error: 'Auction not found' });
    }

    if (auction.seller.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to delete this auction' });
    }

    const bidsCount = await Bid.countDocuments({ auctionId: req.params.id });
    if (bidsCount > 0) {
      return res.status(400).json({ error: 'Cannot delete an auction with active bids' });
    }

    await auction.deleteOne();
    res.json({ message: 'Auction deleted' });
  } catch (error) {
    console.error('Delete auction error:', error);
    if (error.name === 'CastError') {
      return res.status(404).json({ error: 'Auction not found' });
    }
    res.status(500).json({ error: 'Server error while deleting auction' });
  }
});

module.exports = router;
