"use client";
import { motion } from "motion/react";
import { forwardRef } from "react";

import { cn } from "@/lib/utils";

const MenuIcon = forwardRef(({ className, size = 24, isOpen = false, ...props }, ref) => (
  <motion.svg
    ref={ref}
    animate={isOpen ? "open" : "normal"}
    className={cn(className)}
    fill="none"
    height={size}
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="2"
    transition={{ type: "spring", stiffness: 260, damping: 20 }}
    viewBox="0 0 24 24"
    width={size}
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <motion.line
      x1="4"
      y1="6"
      x2="20"
      y2="6"
      variants={{
        normal: { x1: 4, y1: 6, x2: 20, y2: 6 },
        open: { x1: 6, y1: 6, x2: 18, y2: 18 },
      }}
    />
    <motion.line
      x1="4"
      y1="12"
      x2="20"
      y2="12"
      variants={{
        normal: { opacity: 1, scaleX: 1 },
        open: { opacity: 0, scaleX: 0.5 },
      }}
    />
    <motion.line
      x1="4"
      y1="18"
      x2="20"
      y2="18"
      variants={{
        normal: { x1: 4, y1: 18, x2: 20, y2: 18 },
        open: { x1: 6, y1: 18, x2: 18, y2: 6 },
      }}
    />
  </motion.svg>
));

MenuIcon.displayName = "MenuIcon";

export { MenuIcon };
