import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { AnimatedButton } from "@/components/ui/AnimatedButton";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

const bounceVariants = {
  initial: { opacity: 0, scale: 0.8, y: 16 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      type: "spring",
      stiffness: 260,
      damping: 20,
      delay: 0.05,
    },
  },
};

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <motion.div
      variants={bounceVariants}
      initial="initial"
      animate="animate"
      className={`flex flex-col items-center justify-center py-16 text-center ${className ?? ""}`}
    >
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-muted dark:bg-gray-800">
        <Icon className="h-8 w-8 text-muted-foreground dark:text-gray-400" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-foreground dark:text-gray-100">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-xs text-sm text-muted-foreground dark:text-gray-400">{description}</p>
      )}
      {action && (
        <div className="mt-5">
          <AnimatedButton onClick={action.onClick} size="sm">
            {action.label}
          </AnimatedButton>
        </div>
      )}
    </motion.div>
  );
}
