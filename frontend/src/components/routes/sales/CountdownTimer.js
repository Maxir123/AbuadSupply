import React, { useEffect, useState } from "react";

const CountdownTimer = ({
  endDate,
  textColor = "text-gray-700",
  className = "",
  showLabels = false,
  onExpire = null,
}) => {
  const [time, setTime] = useState(null);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (!endDate) return;
    const calc = () => {
      const diff = new Date(endDate) - new Date();
      if (diff <= 0) { setTime(null); setExpired(true); onExpire?.(); return; }
      setExpired(false);
      setTime({
        d: Math.floor(diff / 86400000),
        h: Math.floor((diff / 3600000) % 24),
        m: Math.floor((diff / 60000) % 60),
        s: Math.floor((diff / 1000) % 60),
      });
    };
    calc();
    const i = setInterval(calc, 1000);
    return () => clearInterval(i);
  }, [endDate, onExpire]);

  if (!time) return expired ? <span className={`text-xs ${textColor}`}>Expired</span> : null;

  const units = [time.d, time.h, time.m, time.s];
  const labels = ["d", "h", "m", "s"];

  return (
    <div className={`flex items-center gap-0.5 ${className}`}>
      {units.map((val, i) => (
        <div key={i} className="flex items-center gap-0.5">
          <span className={`text-xs font-bold ${textColor} bg-gray-100 px-1 py-0.5 rounded min-w-[20px] text-center`}>
            {String(val).padStart(2, "0")}
          </span>
          {showLabels && <span className={`text-[8px] ${textColor} opacity-60`}>{labels[i]}</span>}
        </div>
      ))}
    </div>
  );
};

export default CountdownTimer;