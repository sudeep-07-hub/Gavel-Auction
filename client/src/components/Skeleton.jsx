export const AuctionCardSkeleton = () => (
  <div className="bg-[#141720] border-l border-gold/30 h-[400px] flex flex-col overflow-hidden relative">
    <div className="absolute inset-0 shimmer-overlay pointer-events-none z-10"></div>
    <div className="h-[200px] bg-[#1A1D26]"></div>
    <div className="p-6 flex-grow flex flex-col justify-between">
      <div className="space-y-3">
        <div className="h-6 bg-white/5 w-3/4"></div>
        <div className="h-6 bg-white/5 w-1/2"></div>
      </div>
      <div className="flex justify-between items-end mt-6 pt-4 border-t border-white/5">
        <div className="space-y-2">
          <div className="h-3 bg-white/5 w-16"></div>
          <div className="h-6 bg-white/5 w-24"></div>
        </div>
        <div className="space-y-2">
          <div className="h-3 bg-white/5 w-12"></div>
          <div className="h-5 bg-white/5 w-20"></div>
        </div>
      </div>
    </div>

    <style>{shimmerCSS}</style>
  </div>
);

export const BidRowSkeleton = () => (
  <div className="flex justify-between items-center p-5 bg-[#141720] relative overflow-hidden">
    <div className="absolute inset-0 shimmer-overlay pointer-events-none z-10"></div>
    <div className="space-y-2">
      <div className="h-4 bg-white/5 w-28"></div>
      <div className="h-3 bg-white/5 w-16"></div>
    </div>
    <div className="h-5 bg-white/5 w-20"></div>

    <style>{shimmerCSS}</style>
  </div>
);

export const AuctionDetailSkeleton = () => (
  <div className="min-h-screen bg-[#0D0F14] pt-28 pb-20 px-4 sm:px-6 lg:px-8">
    <div className="max-w-7xl mx-auto">
      <div className="flex flex-col lg:flex-row gap-12 lg:gap-16">
        {/* Left column */}
        <div className="lg:w-[60%] space-y-10">
          <div className="bg-[#1A1D26] h-[450px] relative overflow-hidden">
            <div className="absolute inset-0 shimmer-overlay pointer-events-none z-10"></div>
          </div>
          <div className="space-y-4 relative overflow-hidden">
            <div className="absolute inset-0 shimmer-overlay pointer-events-none z-10"></div>
            <div className="h-10 bg-white/5 w-3/4"></div>
            <div className="h-4 bg-white/5 w-1/3"></div>
            <div className="h-4 bg-white/5 w-full mt-8"></div>
            <div className="h-4 bg-white/5 w-5/6"></div>
            <div className="h-4 bg-white/5 w-2/3"></div>
          </div>
        </div>

        {/* Right column */}
        <div className="lg:w-[40%]">
          <div className="bg-[#141720] border-l-2 border-gold/30 p-8 space-y-8 relative overflow-hidden">
            <div className="absolute inset-0 shimmer-overlay pointer-events-none z-10"></div>
            <div className="space-y-2">
              <div className="h-3 bg-white/5 w-20"></div>
              <div className="h-12 bg-white/5 w-40"></div>
            </div>
            <div className="space-y-2 pb-8 border-b border-white/5">
              <div className="h-3 bg-white/5 w-24"></div>
              <div className="h-8 bg-white/5 w-32"></div>
            </div>
            <div className="space-y-3">
              <div className="h-3 bg-white/5 w-28"></div>
              <div className="h-12 bg-white/5 w-full"></div>
              <div className="h-12 bg-white/5 w-full"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <style>{shimmerCSS}</style>
  </div>
);

// Shared shimmer CSS
const shimmerCSS = `
  @keyframes shimmer {
    0%   { transform: translateX(-100%); }
    100% { transform: translateX(100%); }
  }
  .shimmer-overlay::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(
      90deg,
      transparent 0%,
      rgba(255,255,255,0.03) 50%,
      transparent 100%
    );
    animation: shimmer 1.8s infinite;
  }
`;
