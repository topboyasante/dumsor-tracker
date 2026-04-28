import { motion, type MotionProps } from "motion/react"
import { cn } from "@/lib/utils"

const animations: MotionProps = {
  initial: { scale: 0.85, opacity: 0, y: 6 },
  animate: { scale: 1, opacity: 1, y: 0 },
  exit: { scale: 0.85, opacity: 0 },
  transition: { type: "spring", stiffness: 350, damping: 40 },
}

export function AnimatedListItem({
  children,
  delay = 0,
  animateEntry = true,
  className,
}: {
  children: React.ReactNode
  delay?: number
  animateEntry?: boolean
  className?: string
}) {
  return (
    <motion.div
      initial={animateEntry ? animations.initial : false}
      animate={animations.animate}
      exit={animations.exit}
      transition={{ ...(animations.transition as object), delay }}
      layout
      className={cn("w-full", className)}
    >
      {children}
    </motion.div>
  )
}
