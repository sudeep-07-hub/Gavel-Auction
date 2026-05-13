import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';
import { formatPrice } from '../utils/formatPrice';
import { Spinner } from '../components/Spinner';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { addToast } = useToast();
  
  const [bids, setBids] = useState([]);
  const [auctions, setAuctions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState(user?.role === 'seller' ? 'Listings' : 'Bids');

  // Modals/Dialogs
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [auctionToDelete, setAuctionToDelete] = useState(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        if (user.role === 'buyer') {
          const res = await api.get('/bids/my-bids');
          setBids(res.data);
        } else if (user.role === 'seller') {
          const res = await api.get('/auctions/my-listings');
          setAuctions(res.data);
        }
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user]);

  const handleDeleteClick = (auction) => {
    setAuctionToDelete(auction);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    try {
      await api.delete(`/auctions/${auctionToDelete._id}`);
      setAuctions(auctions.filter(a => a._id !== auctionToDelete._id));
      setShowDeleteModal(false);
      setAuctionToDelete(null);
      addToast('Listing deleted successfully', 'success');
    } catch (error) {
      alert(error.response?.data?.error || 'Cannot delete auction with active bids');
      setShowDeleteModal(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Spinner size={40} />
        <p className="font-mono text-xs text-auction-muted uppercase tracking-widest">
          Loading your data...
        </p>
      </div>
    );
  }

  // --- Seller Calculations ---
  const totalListings = auctions.length;
  const activeListings = auctions.filter(a => a.status === 'active').length;
  const totalRevenue = auctions.filter(a => a.status === 'closed').reduce((acc, curr) => acc + (curr.currentBid || 0), 0);

  // --- Buyer Calculations ---
  const totalBidsPlaced = bids.length;
  const auctionsWon = bids.filter(b => b.auctionId?.status === 'closed' && b.amount === b.auctionId?.currentBid).length;
  const totalSpent = bids.filter(b => b.auctionId?.status === 'closed' && b.amount === b.auctionId?.currentBid).reduce((acc, curr) => acc + curr.amount, 0);

  const tabs = user.role === 'seller' ? ['Listings'] : ['Bids'];

  const stats = user.role === 'seller' ? [
    { label: 'Total Listings', value: totalListings },
    { label: 'Active', value: activeListings },
    { label: 'Revenue', value: formatPrice(totalRevenue) }
  ] : [
    { label: 'Total Bids', value: totalBidsPlaced },
    { label: 'Auctions Won', value: auctionsWon },
    { label: 'Total Spent', value: formatPrice(totalSpent) }
  ];

  const columns = user.role === 'seller'
    ? ['Item', 'Status', 'Current Bid', 'End Time', 'Actions']
    : ['Item', 'Bid Amount', 'Status', 'Date', 'Actions'];

  const rows = user.role === 'seller' ? auctions : bids;

  return (
    <div className="min-h-screen bg-auction-bg pt-8 pb-16 px-4 md:px-8 lg:px-16">
      
      {/* Page header */}
      <div className="mb-10">
        <p className="font-mono text-xs text-auction-gold uppercase tracking-[0.3em] mb-3">
          Member portal
        </p>
        <h1 className="font-cormorant text-5xl md:text-6xl text-auction-text font-light">
          Your Dashboard
        </h1>
        <div className="w-12 h-px bg-auction-gold mt-6" />
      </div>

      {/* Tab switcher */}
      <div className="flex border-b border-auction-border mb-8">
        {tabs.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`font-mono text-xs uppercase tracking-widest px-6 py-3 border-b-2 transition-colors duration-150 ${
              activeTab === tab
                ? "border-auction-gold text-auction-gold"
                : "border-transparent text-auction-muted hover:text-auction-text"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {stats.map(s => (
          <div key={s.label} className="bg-auction-card border border-auction-border p-5">
            <p className="font-mono text-2xs text-auction-muted uppercase tracking-widest mb-2">
              {s.label}
            </p>
            <p className="font-mono text-2xl text-auction-text">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Data table */}
      <div className="overflow-x-auto bg-auction-surface border border-auction-border">
        {rows.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-cormorant text-xl italic text-auction-muted">
              No data available yet.
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-auction-border bg-auction-card">
                {columns.map(col => (
                  <th key={col} className="font-mono text-2xs text-auction-muted uppercase tracking-widest text-left py-4 px-6 whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => {
                // If seller, row is an auction. If buyer, row is a bid with populated auctionId.
                const isSeller = user.role === 'seller';
                const auction = isSeller ? row : row.auctionId;
                
                if (!auction) return null; // Safety check for deleted auctions in bid history
                
                const title = auction.title;
                const status = auction.status;
                
                return (
                  <tr key={isSeller ? row._id : row._id}
                    className={`border-b border-auction-border/40 transition-colors ${i % 2 === 0 ? "bg-auction-bg" : "bg-auction-surface"} hover:bg-auction-card`}
                  >
                    <td className="py-4 px-6">
                      <p className="font-cormorant text-lg text-auction-text line-clamp-1">{title}</p>
                    </td>
                    
                    {isSeller ? (
                      <td className="py-4 px-6">
                        <span className={`font-mono text-2xs uppercase tracking-widest ${status === 'active' ? 'text-auction-gold' : 'text-auction-muted'}`}>
                          {status}
                        </span>
                      </td>
                    ) : (
                      <td className="py-4 px-6 font-mono text-sm text-auction-text">
                        {formatPrice(row.amount)}
                      </td>
                    )}
                    
                    {isSeller ? (
                      <td className="py-4 px-6 font-mono text-sm text-auction-text">
                        {formatPrice(auction.currentBid || auction.startPrice)}
                      </td>
                    ) : (
                      <td className="py-4 px-6">
                        <span className={`font-mono text-2xs uppercase tracking-widest ${status === 'active' ? 'text-auction-gold' : 'text-auction-muted'}`}>
                          {status}
                        </span>
                      </td>
                    )}
                    
                    {isSeller ? (
                      <td className="py-4 px-6 font-mono text-xs text-auction-muted whitespace-nowrap">
                        {new Date(auction.endTime).toLocaleDateString()}
                      </td>
                    ) : (
                      <td className="py-4 px-6 font-mono text-xs text-auction-muted whitespace-nowrap">
                        {new Date(row.timestamp || row.createdAt).toLocaleDateString()}
                      </td>
                    )}
                    
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-4">
                        <Link to={`/auction/${auction._id}`} className="font-mono text-xs text-auction-gold hover:text-auction-gold-light uppercase tracking-widest">
                          View
                        </Link>
                        {isSeller && status === 'active' && (!auction.bidCount || auction.bidCount === 0) && (
                          <button
                            onClick={() => handleDeleteClick(auction)}
                            className="font-mono text-xs text-auction-red hover:text-red-400 uppercase tracking-widest"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Delete Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 px-4">
          <div className="bg-auction-surface border border-auction-border p-8 max-w-sm w-full">
            <h3 className="font-cormorant text-2xl text-auction-text mb-2">Delete Listing?</h3>
            <p className="font-sans text-sm text-auction-muted mb-6">
              Are you sure you want to delete "{auctionToDelete?.title}"? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-4">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="btn-ghost"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="btn-gold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Dashboard;
