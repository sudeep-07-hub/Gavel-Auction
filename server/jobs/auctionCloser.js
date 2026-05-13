const cron = require('node-cron');
const Auction = require('../models/Auction');
const Bid = require('../models/Bid');
const Notification = require('../models/Notification');
const { broadcastAuctionEnd } = require('../socket/handlers');

const auctionCloser = (io) => {
  // Run every 60 seconds
  cron.schedule('* * * * *', async () => {
    try {
      const now = new Date();
      
      // Find all auctions where status === "active" AND endTime <= now
      const expiredAuctions = await Auction.find({
        status: 'active',
        endTime: { $lte: now },
      });

      if (expiredAuctions.length === 0) return;

      let closedCount = 0;

      for (const auction of expiredAuctions) {
        // Find highest bid
        const highestBid = await Bid.findOne({ auctionId: auction._id }).sort({ amount: -1 });
        
        let winnerId = null;
        let finalAmount = auction.currentBid;

        if (highestBid) {
          winnerId = highestBid.userId;
          finalAmount = highestBid.amount;

          // Create Notification for winner
          await Notification.create({
            userId: winnerId,
            type: 'won',
            message: `Congratulations! You won the auction for "${auction.title}" with a bid of $${finalAmount}.`,
          });
        }

        // Set auction.status = "closed", auction.winner
        auction.status = 'closed';
        auction.winner = winnerId;
        await auction.save();

        // Emit broadcastAuctionEnd via the imported io instance
        broadcastAuctionEnd(io, auction._id.toString(), winnerId, finalAmount);
        
        closedCount++;
      }

      console.log(`[Cron] Processed ${closedCount} expired auction(s) at ${new Date().toISOString()}`);
    } catch (error) {
      console.error('[Cron] Error in auction closer job:', error);
    }
  });

  console.log('✓ Auction closer cron job scheduled (runs every 60s)');
};

module.exports = auctionCloser;
