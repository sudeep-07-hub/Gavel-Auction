import { useState, useEffect, useMemo } from 'react';
import api from '../api/axios';
import AuctionCard from '../components/AuctionCard';
import AuctionCardSkeleton from '../components/AuctionCardSkeleton';

const FILTERS = ['All', 'Ending soon', 'New listings'];

const Home = () => {
  const [auctions, setAuctions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');

  const fetchAuctions = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/auctions');
      setAuctions(data);
    } catch (err) {
      console.error('Fetch auctions error:', err);
      setError('Failed to load auctions. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuctions();
  }, []);

  const filtered = useMemo(() => {
    return auctions
      .filter(a => a.title.toLowerCase().includes(search.toLowerCase()))
      .filter(a => {
        if (filter === 'Ending soon') {
          return new Date(a.endTime).getTime() - Date.now() < 6 * 60 * 60 * 1000;
        }
        if (filter === 'New listings') {
          return Date.now() - new Date(a.createdAt).getTime() < 24 * 60 * 60 * 1000;
        }
        return true;
      });
  }, [auctions, search, filter]);

  return (
    <div className="min-h-screen bg-auction-bg pt-8 pb-16 px-4 md:px-8 lg:px-16">
      
      {/* Page header section */}
      <div className="mb-10">
        <p className="font-mono text-xs text-auction-gold uppercase tracking-[0.3em] mb-3">
          Live sessions
        </p>
        <h1 className="font-cormorant text-5xl md:text-6xl text-auction-text font-light">
          Live Auctions
        </h1>
        <p className="font-mono text-xs text-auction-muted mt-2">
          Curated items — Real-time bidding
        </p>
        <div className="w-12 h-px bg-auction-gold mt-4" />
      </div>

      {/* Search + filter bar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-8">
        <input
          type="text"
          placeholder="Search auctions..."
          className="input-dark flex-1"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="flex gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`font-mono text-2xs uppercase tracking-widest px-4 py-2 border transition-colors duration-150 ${
                filter === f
                  ? "border-auction-gold text-auction-gold bg-auction-gold/10"
                  : "border-auction-border text-auction-muted hover:border-auction-gold/50"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Results count */}
      {!loading && !error && (
        <p className="font-mono text-2xs text-auction-muted uppercase tracking-widest mb-6">
          {filtered.length} {filtered.length === 1 ? 'lot' : 'lots'} available
        </p>
      )}

      {/* Error state */}
      {error && (
        <div className="flex flex-col items-center justify-center py-20">
          <p className="font-mono text-auction-red text-xs uppercase tracking-widest mb-4">{error}</p>
          <button
            onClick={fetchAuctions}
            className="btn-ghost"
          >
            Retry
          </button>
        </div>
      )}

      {/* Content */}
      {!error && (
        loading ? (
          /* Loading grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array(6).fill(0).map((_, i) => (
              <AuctionCardSkeleton key={i} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          /* Empty state */
          <div className="flex flex-col items-center justify-center py-32">
            <div className="w-px h-16 bg-auction-gold/30 mb-8" />
            <p className="font-cormorant text-2xl italic text-auction-muted">
              No lots match your search.
            </p>
            <button
              onClick={() => { setSearch(""); setFilter("All"); }}
              className="font-mono text-xs text-auction-gold mt-4 uppercase tracking-widest hover:underline"
            >
              Clear filters
            </button>
          </div>
        ) : (
          /* Auction grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((auction, index) => (
              <AuctionCard key={auction._id} auction={auction} index={index} />
            ))}
          </div>
        )
      )}
    </div>
  );
};

export default Home;
