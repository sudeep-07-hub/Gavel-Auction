const AuctionCardSkeleton = () => {
  return (
    <div className="bg-auction-surface border-l-2 border-auction-border border-t border-r border-b border-auction-border h-full flex flex-col">
      {/* Image placeholder */}
      <div className="w-full h-52 skeleton shrink-0" />
      
      {/* Content placeholder */}
      <div className="p-5 space-y-3 flex flex-col flex-grow">
        <div className="skeleton h-3 w-16 rounded-none" />
        <div className="skeleton h-5 w-4/5 rounded-none" />
        <div className="skeleton h-4 w-3/5 rounded-none" />
        
        <div className="mt-auto pt-2 flex justify-between items-end">
          <div className="space-y-1.5">
            <div className="skeleton h-2 w-20 rounded-none" />
            <div className="skeleton h-5 w-28 rounded-none" />
          </div>
          <div className="skeleton h-4 w-16 rounded-none" />
        </div>
      </div>
    </div>
  );
};

export default AuctionCardSkeleton;
