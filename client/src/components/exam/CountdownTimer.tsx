import { useState, useEffect, useRef, type FC } from 'react';
import { Clock } from 'lucide-react';

interface CountdownTimerProps {
  expiresAt: string;
  onTimeUp: () => void;
}

export const CountdownTimer: FC<CountdownTimerProps> = ({ expiresAt, onTimeUp }) => {
  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    const diff = Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000);
    return diff > 0 ? diff : 0;
  });

  const hasTriggeredRef = useRef(false);

  useEffect(() => {
    const updateTimer = () => {
      const remaining = Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000);
      if (remaining <= 0) {
        setSecondsLeft(0);
        if (!hasTriggeredRef.current) {
          hasTriggeredRef.current = true;
          onTimeUp();
        }
      } else {
        setSecondsLeft(remaining);
      }
    };

    updateTimer();
    const timerId = window.setInterval(updateTimer, 1000);

    // Cleanup bắt buộc khi component unmount
    return () => window.clearInterval(timerId);
  }, [expiresAt, onTimeUp]);

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const formatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  const isUrgent = secondsLeft <= 60;

  return (
    <div
      className={`flex items-center gap-2 px-4 py-2 rounded-lg font-mono text-lg font-bold border ${
        isUrgent
          ? 'bg-red-50 text-red-600 border-red-300 animate-pulse dark:bg-red-900/30 dark:text-red-400 dark:border-red-700'
          : 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-700'
      }`}
    >
      <Clock className="w-5 h-5" />
      <span>{formatted}</span>
    </div>
  );
};