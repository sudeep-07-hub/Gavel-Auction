import { useState, useEffect } from 'react';
import { formatPrice } from '../utils/formatPrice';

const truncateEmail = (email) => {
  if (!email) return "Unknown";
  const parts = email.split('@');
  if (parts.length !== 2) return email;
  const [name, domain] = parts;
  const truncatedName = name.length > 3 ? name.substring(0, 3) + '***' : name + '***';
  return `${truncatedName}@${domain}`;
};

const timeAgo = (isoDate) => {
  if (!isoDate) return '';
  const diff = Date.now() - new Date(isoDate).getTime();
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
};

const BidFeed = ({ auctionId, initialBids = [], socket }) => {
  const [bids, setBids] = useState([]);
  const [newBidId, setNewBidId] = useState(null);

  // Sync with initial bids when they load
  useEffect(() => {
    setBids(initialBids);
  }, [initialBids]);

  // Socket wiring
  useEffect(() => {
    if (!socket) return;
    
    const handleNewBid = (bid) => {
      // Assuming bid has auctionId, ensure it matches
      if (bid.auctionId && bid.auctionId !== auctionId) return;
      
      const incomingId = bid._id || bid.timestamp || Date.now();
      setNewBidId(incomingId);
      
      // Remove new highlight after animation
      setTimeout(() => {
        setNewBidId((current) => (current === incomingId ? null : current));
      }, 1000);
      
      setBids((prev) => {
        // Create formatted bid matching expected structure
        const formattedBid = {
          _id: incomingId,
          userId: { email: bid.bidder || bid.userId?.email },
          amount: bid.amount,
          timestamp: bid.timestamp || new Date().toISOString(),
          ...bid
        };
        return [formattedBid, ...prev].slice(0, 50);
      });
    };

    socket.off("bid:broadcast");
    socket.on("bid:broadcast", handleNewBid);

    return () => {
      socket.off("bid:broadcast", handleNewBid);
    };
  }, [socket, auctionId]);

  return (
    <div className="mt-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-1.5 h-1.5 rounded-full bg-auction-gold animate-pulse" />
        <p className="font-mono text-xs text-auction-muted uppercase tracking-widest">
          Live bid feed
        </p>
      </div>
      <div className="w-full h-px bg-auction-border mb-4" />

      {/* Feed container */}
      <div className="max-h-96 overflow-y-auto pr-2 custom-scrollbar-nav">
        {bids.length === 0 ? (
          <p className="font-cormorant text-lg italic text-auction-muted text-center py-8">
            No bids yet. Be the first.
          </p>
        ) : (
          bids.map((bid) => {
            const isNew = bid._id === newBidId;
            return (
              <div
                key={bid._id}
                className={`flex justify-between items-center py-3 border-b border-auction-border/50 transition-colors duration-500 ${
                  isNew ? "bg-auction-gold/10 px-2" : ""
                }`}
              >
                <div>
                  <span className="font-mono text-xs text-auction-text">
                    {truncateEmail(bid.userId?.email || bid.bidder)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-mono text-sm text-auction-gold">
                    {formatPrice(bid.amount)}
                  </span>
                  <span className="font-mono text-2xs text-auction-muted block">
                    {timeAgo(bid.timestamp)}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      <style>{`
        .custom-scrollbar-nav::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar-nav::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar-nav::-webkit-scrollbar-thumb { background: #2A2D35; border-radius: 2px; }
        .custom-scrollbar-nav::-webkit-scrollbar-thumb:hover { background: #C9A84C; }
      `}</style>
    </div>
  );
};

export default BidFeed;
