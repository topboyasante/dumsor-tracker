import { Toaster } from "sileo"

import { useTheme } from "@/components/theme-provider"

export function AppToaster() {
  const { theme } = useTheme()
  return <Toaster theme={theme} position="top-center" />
}
