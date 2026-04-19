import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import type { ComponentPropsWithoutRef } from "react";

type ButtonProps = ComponentPropsWithoutRef<typeof Button>;

/**
 * AnimatedButton — wrapper de shadcn Button avec micro-interactions Framer Motion.
 * Accepte toutes les props de Button.
 */
export function AnimatedButton({ children, className, disabled, ...props }: ButtonProps) {
  return (
    <motion.div
      whileHover={disabled ? {} : { scale: 1.02 }}
      whileTap={disabled ? {} : { scale: 0.98 }}
      transition={{ type: "spring", stiffness: 400, damping: 17 }}
      style={{ display: "inline-flex" }}
    >
      <Button className={className} disabled={disabled} {...props}>
        {children}
      </Button>
    </motion.div>
  );
}
