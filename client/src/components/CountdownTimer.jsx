import { useState, useEffect } from 'react';

const CountdownTimer = ({ endTime, onExpire, compact = false }) => {
  const [distance, setDistance] = useState(0);
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    const calculateDistance = () => {
      const dist = new Date(endTime).getTime() - Date.now();
      if (dist <= 0) {
        setIsExpired(true);
        setDistance(0);
        if (onExpire) onExpire();
        return 0;
      }
      setDistance(dist);
      return dist;
    };

    // Initial calculation
    const initialDist = calculateDistance();
    if (initialDist <= 0) return;

    const interval = setInterval(() => {
      const currentDist = calculateDistance();
      if (currentDist <= 0) clearInterval(interval);
    }, 1000);

    return () => clearInterval(interval);
  }, [endTime, onExpire]);

  if (isExpired) {
    return (
      <span className="font-mono text-xs text-auction-muted uppercase">
        Closed
      </span>
    );
  }

  const days = Math.floor(distance / (1000 * 60 * 60 * 24));
  const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((distance % (1000 * 60)) / 1000);

  const isUrgent = distance < 60 * 1000;

  if (compact) {
    let compactString = '';
    if (days > 0) {
      compactString = `${days}d ${hours}h`;
    } else if (hours > 0) {
      compactString = `${hours}h ${minutes}m`;
    } else if (minutes > 0) {
      compactString = `${minutes}m ${String(seconds).padStart(2, '0')}s`;
    } else {
      compactString = `${String(seconds).padStart(2, '0')}s`;
    }

    return (
      <span className={`font-mono text-xs ${isUrgent ? 'text-auction-red animate-pulse' : 'text-auction-muted'}`}>
        {compactString}
      </span>
    );
  }

  const timeBlocks = [
    { value: days, label: 'days' },
    { value: hours, label: 'hrs' },
    { value: minutes, label: 'min' },
    { value: seconds, label: 'sec' },
  ].filter((u, i, arr) => {
    // Show from the largest non-zero unit down to seconds
    if (u.label === 'sec') return true;
    if (u.value > 0) return true;
    // If a larger unit was > 0, we must show this unit even if 0 (e.g. 1d 0h)
    const hasLargerUnit = arr.slice(0, i).some((prev) => prev.value > 0);
    return hasLargerUnit;
  });

  return (
    <div className="flex gap-3">
      {timeBlocks.map(({ value, label }) => (
        <div key={label} className="text-center">
          <div
            className={`font-mono text-2xl leading-none ${
              isUrgent ? 'text-auction-red animate-pulse' : 'text-auction-text'
            }`}
          >
            {String(value).padStart(2, '0')}
          </div>
          <div className="font-mono text-2xs text-auction-muted uppercase mt-1">
            {label}
          </div>
        </div>
      ))}
    </div>
  );
};

export default CountdownTimer;
