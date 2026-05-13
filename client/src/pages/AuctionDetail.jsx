import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSocket } from '../hooks/useSocket';
import { formatPrice } from '../utils/formatPrice';
import { Spinner } from '../components/Spinner';
import CountdownTimer from '../components/CountdownTimer';
import BidForm from '../components/BidForm';
import BidFeed from '../components/BidFeed';

const AuctionDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const socket = useSocket();

  const [auction, setAuction] = useState(null);
  const [currentBid, setCurrentBid] = useState(0);
  const [initialBids, setInitialBids] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Price flash animation ref
  const priceRef = useRef(null);

  const triggerPriceFlash = useCallback(() => {
    if (!priceRef.current) return;
    priceRef.current.classList.add('price-flash');
    setTimeout(() => {
      if (priceRef.current) {
        priceRef.current.classList.remove('price-flash');
      }
    }, 700);
  }, []);

  // ── Fetch auction data on mount ─────────────────────────
  useEffect(() => {
    const fetchAuctionData = async () => {
      try {
        const { data } = await api.get(`/auctions/${id}`);
        setAuction(data.auction);
        setCurrentBid(data.auction.currentBid);
        setInitialBids(data.bids || []);
      } catch (err) {
        setError('Auction not found or server error');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchAuctionData();
  }, [id]);

  // ── Socket wiring ───────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    socket.emit('join:auction', id);

    const handleBidBroadcast = (bid) => {
      setCurrentBid(bid.amount);
      setInitialBids((prev) => [
        {
          _id: bid.timestamp || Date.now(),
          userId: { email: bid.bidder },
          amount: bid.amount,
          timestamp: bid.timestamp,
        },
        ...prev,
      ].slice(0, 50));
      triggerPriceFlash();
    };

    const handleAuctionEnd = ({ winner, finalAmount }) => {
      setAuction((prev) => ({
        ...prev,
        status: 'closed',
        winner: winner,
      }));
      setCurrentBid(finalAmount);
      addToast('This auction has closed.', 'info');
    };

    socket.on('bid:broadcast', handleBidBroadcast);
    socket.on('auction:end', handleAuctionEnd);

    return () => {
      socket.emit('leave:auction', id);
      socket.off('bid:broadcast', handleBidBroadcast);
      socket.off('auction:end', handleAuctionEnd);
    };
  }, [socket, id, triggerPriceFlash, addToast]);

  const handleExpire = () => {
    // If not closed locally yet, wait for socket signal or refresh logic
  };

  const handleBidSuccess = () => {
    addToast('Bid placed! You are currently winning.', 'success');
  };

  // ── Loading state ───────────────────────────────────────
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Spinner size={40} />
        <p className="font-mono text-xs text-auction-muted uppercase tracking-widest">
          Loading auction...
        </p>
      </div>
    );
  }

  // ── Error / not found state ─────────────────────────────
  if (error || !auction) {
    return (
      <div className="min-h-screen bg-auction-bg flex flex-col items-center justify-center pt-20 px-4">
        <div className="w-16 h-px bg-auction-gold/30 mb-8"></div>
        <h2 className="text-4xl font-cormorant text-auction-text mb-4">Not Found</h2>
        <p className="font-mono text-auction-muted text-sm mb-10 text-center max-w-sm">{error}</p>
        <button
          onClick={() => navigate('/')}
          className="btn-ghost text-xs"
        >
          Return Home
        </button>
      </div>
    );
  }

  // ── Derived state ───────────────────────────────────────
  const isEligibleBidder = user &&
    user.role === "buyer" &&
    auction.seller?._id !== user.id &&
    auction.status === "active";

  const isOwnListing = user &&
    user.role === "seller" &&
    auction.seller?._id === user.id;

  return (
    <div className="min-h-screen bg-auction-bg pt-8 pb-16">
      <div className="max-w-7xl mx-auto px-4 md:px-8 lg:px-16">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-8 lg:gap-12">
          
          {/* LEFT COLUMN */}
          <div>
            {/* Image */}
            <div className="w-full aspect-[4/3] bg-auction-card overflow-hidden mb-8">
              {auction.imageUrl ? (
                <img src={auction.imageUrl} alt={auction.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <span className="font-cormorant text-6xl text-auction-gold/20">
                    {auction.title?.[0] ?? "G"}
                  </span>
                </div>
              )}
            </div>

            {/* Title + meta */}
            <p className="font-mono text-2xs text-auction-gold uppercase tracking-[0.3em] mb-3">
              {auction.status === "active" ? "● Live now" : "○ Closed"}
            </p>
            <h1 className="font-cormorant text-4xl md:text-5xl text-auction-text font-light leading-tight mb-4">
              {auction.title}
            </h1>
            <div className="w-12 h-px bg-auction-gold mb-6" />
            <p className="font-sans text-sm text-auction-muted leading-relaxed mb-4 whitespace-pre-line">
              {auction.description}
            </p>
            <p className="font-mono text-2xs text-auction-muted">
              Listed by <span className="text-auction-text">{auction.seller?.email}</span>
            </p>

            {/* BidFeed below on desktop */}
            <div className="mt-10">
              <BidFeed auctionId={auction._id} initialBids={initialBids} socket={socket} />
            </div>
          </div>

          {/* RIGHT COLUMN — sticky bid panel */}
          <div className="lg:sticky lg:top-24 self-start">
            <div className="bg-auction-surface border-l-2 border-auction-gold border-t border-r border-b border-auction-border p-6">
              
              {/* Current bid */}
              <p className="font-mono text-2xs text-auction-muted uppercase tracking-widest mb-2">
                Current bid
              </p>
              <p ref={priceRef} className="font-mono text-5xl text-auction-gold leading-none mb-1 transition-colors duration-300">
                {formatPrice(currentBid || auction.startPrice)}
              </p>
              <p className="font-mono text-2xs text-auction-muted mb-6">
                {currentBid ? `${initialBids.length} bid${initialBids.length !== 1 ? "s" : ""}` : "Starting price"}
              </p>

              {/* Divider */}
              <div className="w-full h-px bg-auction-border mb-6" />

              {/* Countdown */}
              <p className="font-mono text-2xs text-auction-muted uppercase tracking-widest mb-2">
                Time remaining
              </p>
              <div className="mb-6">
                <CountdownTimer endTime={auction.endTime} onExpire={handleExpire} />
              </div>

              {/* Bid form or winner panel */}
              {auction.status === "active" && isEligibleBidder && (
                <BidForm
                  auctionId={auction._id}
                  currentBid={currentBid}
                  startPrice={auction.startPrice}
                  onBidSuccess={handleBidSuccess}
                />
              )}

              {auction.status === "active" && isOwnListing && (
                <div className="border border-auction-border px-4 py-3">
                  <p className="font-mono text-xs text-auction-muted text-center">
                    Your listing
                  </p>
                </div>
              )}

              {auction.status === "closed" && (
                <div className="border-l-2 border-auction-gold border-t border-r border-b border-auction-border px-4 py-5 text-center">
                  <p className="font-mono text-2xs text-auction-muted uppercase tracking-widest mb-3">
                    Auction closed
                  </p>
                  <p className="font-mono text-2xs text-auction-muted uppercase tracking-widest mb-1">
                    Winner
                  </p>
                  <p className="font-cormorant text-2xl text-auction-gold">
                    {auction.winner?.email ?? auction.winner ?? "No winner"}
                  </p>
                  <p className="font-mono text-sm text-auction-text mt-2">
                    {formatPrice(currentBid)}
                  </p>
                </div>
              )}
            </div>

          </div>

        </div>
      </div>

      {/* Price flash animation CSS */}
      <style>{`
        @keyframes flash {
          0%   { color: #FFFFFF; text-shadow: 0 0 20px rgba(255,255,255,0.3); }
          100% { color: #C9A84C; text-shadow: none; }
        }
        .price-flash {
          animation: flash 700ms ease-out;
        }
      `}</style>
    </div>
  );
};

export default AuctionDetail;
