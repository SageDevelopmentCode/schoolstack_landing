import type { ComponentType } from "react";
import MicahsMissionRecap from "@/components/demo/recaps/MicahsMissionRecap";

/**
 * Every recap, imported statically, for the print page (/demo/<route>/recap) only. The tour
 * loads recaps lazily through RECAP_REGISTRY instead, so never import this from the demo shell.
 * Keyed by the demo's `config.slug`, like the registry.
 */
export const RECAP_PAGES: Record<string, ComponentType<{ print?: boolean }>> = {
  "micahs-mission-school": MicahsMissionRecap,
};
