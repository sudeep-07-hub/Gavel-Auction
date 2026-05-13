import { useState } from 'react';
import api from '../api/axios';
import { formatPrice } from '../utils/formatPrice';
import { Spinner } from './Spinner';

const BidForm = ({ auctionId, currentBid, startPrice, onBidSuccess }) => {
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [successFlash, setSuccessFlash] = useState(false);

  const minBid = currentBid > 0 ? currentBid + 1 : startPrice;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const bidValue = parseFloat(amount);
    
    if (isNaN(bidValue)) {
      setError('Please enter a valid amount');
      return;
    }

    if (bidValue < minBid) {
      setError(`Bid must be at least ${formatPrice(minBid)}`);
      return;
    }

    setLoading(true);

    try {
      const { data } = await api.post('/bids', {
        auctionId,
        amount: bidValue,
      });

      setSuccessFlash(true);
      setTimeout(() => setSuccessFlash(false), 800);
      
      setAmount('');
      if (onBidSuccess) onBidSuccess(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to place bid');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-6">
      <form onSubmit={handleSubmit}>
        <label htmlFor="bidAmount" className="font-mono text-2xs text-auction-muted uppercase tracking-widest block mb-2">
          Place your bid
        </label>
        
        <div className="relative mb-4">
          <span className="absolute left-4 top-1/2 transform -translate-y-1/2 font-mono text-auction-gold/50 text-lg">
            ₹
          </span>
          <input
            id="bidAmount"
            type="number"
            step="1"
            min={minBid}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className={`input-dark w-full pl-10 text-lg ${
              successFlash ? 'border-green-500/50 focus:border-green-500 focus:ring-green-500' : ''
            }`}
            placeholder={`Min. ${formatPrice(minBid)}`}
            disabled={loading}
          />
        </div>

        {error && (
          <p className="font-mono text-2xs text-auction-red mb-4">{error}</p>
        )}

        <button 
          type="submit" 
          disabled={loading}
          className={`w-full flex items-center justify-center gap-2 ${
            successFlash
              ? 'bg-green-500 text-white font-mono text-sm uppercase tracking-widest px-6 py-3 transition-all duration-150'
              : 'btn-gold'
          }`}
        >
          {loading ? (
            <>
              <Spinner size={16} className="text-auction-bg" />
              <span>Placing bid...</span>
            </>
          ) : successFlash ? (
            'Bid Accepted ✓'
          ) : (
            'Place Bid'
          )}
        </button>
      </form>
    </div>
  );
};

export default BidForm;
