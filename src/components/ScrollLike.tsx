import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ArrowUp, ThumbsUp } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const clamp = (n: number, min = 0, max = 100) => Math.max(min, Math.min(max, n));

export default function ScrollLike() {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const [hover, setHover] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const scrollTop = doc.scrollTop || document.body.scrollTop;
      const scrollHeight = doc.scrollHeight - doc.clientHeight;
      const pct = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;
      setProgress(clamp(pct));
      setVisible(scrollTop > 300);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  const size = 52;
  const stroke = 4;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const dash = circumference * (progress / 100);

  return (
    <div className="fixed bottom-6 right-6 z-50 pointer-events-none">
      <TooltipProvider delayDuration={150}>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="relative pointer-events-auto">
              {/* Progress ring */}
              <svg
                width={size}
                height={size}
                viewBox={`0 0 ${size} ${size}`}
                className="absolute -inset-1 drop-shadow-sm"
                aria-hidden
              >
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  stroke="rgba(255,255,255,0.35)"
                  strokeWidth={stroke}
                  fill="none"
                />
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  stroke="url(#grad)"
                  strokeWidth={stroke}
                  strokeLinecap="round"
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  fill="none"
                />
                <defs>
                  <linearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#22c55e" />
                    <stop offset="100%" stopColor="#3b82f6" />
                  </linearGradient>
                </defs>
              </svg>

              {/* FAB */}
              <Button
                variant="ghost"
                size="icon"
                aria-label="Like"
                title="Like"
                onMouseEnter={() => setHover(true)}
                onMouseLeave={() => setHover(false)}
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="h-12 w-12 rounded-full bg-white/80 dark:bg-neutral-900/70 backdrop-blur border border-white/30 dark:border-white/10 shadow-lg hover:shadow-xl text-primary transition-all duration-200"
              >
                {hover ? <ThumbsUp className="h-5 w-5" /> : <ArrowUp className="h-5 w-5" />}
              </Button>
            </div>
          </TooltipTrigger>
          <TooltipContent side="left" className="text-xs">
            Remonter en haut
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}
