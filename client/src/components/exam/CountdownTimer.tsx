import { useState, useEffect, useRef, type FC } from 'react';
import { Clock } from 'lucide-react';

interface CountdownTimerProps {
  expiresAt: string;
  serverTimeOffset?: number; // = serverNowMs - clientNowMs lúc nhận API /start
  onTimeUp: () => void;
}

const getRemainingSeconds = (expiresAt: string, serverTimeOffset: number): number => {
  const estimatedServerNow = Date.now() + serverTimeOffset;
  const diff = Math.floor((new Date(expiresAt).getTime() - estimatedServerNow) / 1000);
  return diff > 0 ? diff : 0;
};

export const CountdownTimer: FC<CountdownTimerProps> = ({
  expiresAt,
  serverTimeOffset = 0,
  onTimeUp,
}) => {
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    getRemainingSeconds(expiresAt, serverTimeOffset)
  );

  const onTimeUpRef = useRef(onTimeUp);
  const hasTriggeredRef = useRef(false);
  const lastExpiresAtRef = useRef(expiresAt);

  useEffect(() => {
    onTimeUpRef.current = onTimeUp;
  }, [onTimeUp]);

  useEffect(() => {
    if (lastExpiresAtRef.current !== expiresAt) {
      lastExpiresAtRef.current = expiresAt;
      hasTriggeredRef.current = false;
    }

    const updateTimer = () => {
      const remaining = getRemainingSeconds(expiresAt, serverTimeOffset);
      setSecondsLeft(remaining);

      if (remaining === 0 && !hasTriggeredRef.current) {
        hasTriggeredRef.current = true;
        onTimeUpRef.current();
      }
      return remaining;
    };

    if (updateTimer() === 0) return;

    const timerId = window.setInterval(() => {
      if (updateTimer() === 0) {
        window.clearInterval(timerId);
      }
    }, 1000);

    // Cleanup bắt buộc khi component unmount
    return () => window.clearInterval(timerId);
  }, [expiresAt, serverTimeOffset]);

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