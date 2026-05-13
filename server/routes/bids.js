const express = require('express');
const Auction = require('../models/Auction');
const Bid = require('../models/Bid');
const Notification = require('../models/Notification');
const auth = require('../middleware/auth');
const { bidLimiter } = require('../middleware/rateLimiter');
const { broadcastBid, notifyUser } = require('../socket/handlers');

const router = express.Router();

// POST /api/bids (auth required, role: buyer)
router.post('/', auth, bidLimiter, async (req, res) => {
  try {
    if (req.user.role !== 'buyer') {
      return res.status(403).json({ error: 'Only buyers can place bids' });
    }

    const { auctionId, amount } = req.body;

    if (!auctionId || amount === undefined) {
      return res.status(400).json({ error: 'Auction ID and amount are required' });
    }

    const bidAmount = parseFloat(amount);
    if (isNaN(bidAmount) || bidAmount < 1) {
      return res.status(400).json({ error: 'Bid amount must be a positive number' });
    }

    // Pre-flight check: fetch auction to validate business rules
    const auction = await Auction.findById(auctionId);

    if (!auction) {
      return res.status(404).json({ error: 'Auction not found' });
    }

    if (auction.status !== 'active') {
      return res.status(400).json({ error: 'Auction is not active' });
    }

    if (new Date(auction.endTime) <= new Date()) {
      return res.status(400).json({ error: 'Auction has already ended' });
    }

    if (auction.seller.toString() === req.user.id) {
      return res.status(400).json({ error: 'Cannot bid on your own auction' });
    }

    // Check if this is the first bid
    const bidsExist = await Bid.exists({ auctionId });
    if (!bidsExist) {
      if (bidAmount <= auction.startPrice) {
        return res.status(400).json({ error: `Initial bid must be greater than start price ($${auction.startPrice})` });
      }
    } else {
      if (bidAmount <= auction.currentBid) {
        return res.status(400).json({ error: `Bid must be higher than current bid ($${auction.currentBid})` });
      }
    }

    // ── ATOMIC GUARD ──────────────────────────────────────────────
    // Use findOneAndUpdate with $lt so that if two requests arrive
    // at the same millisecond, only the one with the truly higher
    // amount will succeed. The other gets a 409 Conflict.
    const updatedAuction = await Auction.findOneAndUpdate(
      {
        _id: auctionId,
        status: 'active',
        endTime: { $gt: new Date() },
        currentBid: { $lt: bidAmount },
      },
      { $set: { currentBid: bidAmount } },
      { new: true }
    );

    if (!updatedAuction) {
      return res.status(409).json({
        error: 'Bid rejected. Another bid was placed at the same time or your amount is not higher.',
      });
    }

    // Only create the Bid document if the auction update succeeded
    const bid = await Bid.create({
      auctionId,
      userId: req.user.id,
      amount: bidAmount,
    });

    // ── Broadcast bid to everyone watching this auction ──────────
    const io = req.app.get('io');
    if (io) {
      broadcastBid(io, auctionId, {
        bidder: req.user.email,
        amount: bidAmount,
        timestamp: new Date(),
        auctionId,
      });
    }

    // ── Outbid notification (DB + real-time push) ────────────────
    // Find the previous highest bid — skip(1) because the bid we just
    // placed is now the top result in a descending sort.
    const prevHighest = await Bid.find({ auctionId })
      .sort({ amount: -1 })
      .skip(1)
      .limit(1);

    if (prevHighest.length > 0) {
      const outbidUserId = prevHighest[0].userId.toString();
      if (outbidUserId !== req.user.id) {
        // Persist notification to DB
        const notif = await Notification.create({
          userId: outbidUserId,
          type: 'outbid',
          message: `You were outbid on "${updatedAuction.title}". New highest bid: $${bidAmount.toLocaleString()}`,
        });

        // Push to user's personal socket room in real-time
        if (io) {
          notifyUser(io, outbidUserId, notif);
        }
      }
    }

    res.status(201).json({ bid, newCurrentBid: bidAmount });
  } catch (error) {
    console.error('Place bid error:', error);
    res.status(500).json({ error: 'Server error while placing bid' });
  }
});

// GET /api/bids/my-bids (auth required)
router.get('/my-bids', auth, async (req, res) => {
  try {
    const bids = await Bid.find({ userId: req.user.id })
      .populate('auctionId', 'title status currentBid')
      .sort({ timestamp: -1 })
      .lean();

    res.json(bids);
  } catch (error) {
    console.error('Fetch my bids error:', error);
    res.status(500).json({ error: 'Server error while fetching your bids' });
  }
});

module.exports = router;
