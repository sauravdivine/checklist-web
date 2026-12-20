import { toast } from "sonner"

// For the parts of the design that are only a placeholder. Search for `comingSoon` to find them all.
export function comingSoon(feature: string) {
  toast(`${feature}: coming soon.`, { id: "coming-soon" }) // one id, so clicking again does not stack toasts
}
