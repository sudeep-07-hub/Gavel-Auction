import { useNavigate } from "react-router-dom";
import { formatPrice } from "../utils/formatPrice";
import CountdownTimer from "./CountdownTimer";

const AuctionCard = ({ auction, index }) => {
  const navigate = useNavigate();

  const getInitials = (title) => {
    return title.substring(0, 2).toUpperCase();
  };

  const lotNumber = index !== undefined ? `LOT ${(index + 1).toString().padStart(3, '0')}` : 'LOT ---';

  return (
    <div
      onClick={() => navigate(`/auction/${auction._id}`)}
      className="cursor-pointer group bg-auction-surface border-l-2 border-auction-gold border-t border-r border-b border-auction-border hover:border-l-auction-gold-light transition-all duration-200 flex flex-col h-full"
    >
      {/* Image area */}
      {auction.imageUrl ? (
        <img
          src={auction.imageUrl}
          alt={auction.title}
          className="w-full h-52 object-cover shrink-0"
        />
      ) : (
        <div className="bg-auction-card h-52 flex items-center justify-center shrink-0">
          <span className="font-cormorant text-4xl text-auction-gold/30">
            {getInitials(auction.title)}
          </span>
        </div>
      )}

      {/* Body */}
      <div className="p-5 flex flex-col flex-grow">
        <p className="font-mono text-2xs text-auction-muted uppercase tracking-widest">
          {lotNumber}
        </p>
        
        <h3 className="font-cormorant text-xl text-auction-text leading-tight line-clamp-2 mt-1 group-hover:translate-x-0.5 transition-transform duration-200">
          {auction.title}
        </h3>
        
        <div className="w-8 h-px bg-auction-gold/40 my-3" />
        
        <div className="mt-auto">
          <div className="flex justify-between items-end">
            <div>
              <p className="font-mono text-2xs text-auction-muted uppercase tracking-widest">
                Current bid
              </p>
              <p className="font-mono text-lg text-auction-gold mt-0.5">
                {formatPrice(auction.currentBid || auction.startPrice)}
              </p>
            </div>
            
            <div className="text-right">
              <CountdownTimer endTime={auction.endTime} compact />
            </div>
          </div>
          
          <p className="font-mono text-2xs text-auction-muted mt-3">
            {auction.bidCount || 0} bids
          </p>
        </div>
      </div>
    </div>
  );
};

export default AuctionCard;
