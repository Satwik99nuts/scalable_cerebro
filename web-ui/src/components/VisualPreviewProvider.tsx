"use client";

import { createContext, useContext, type ReactNode } from "react";
const VisualPreviewContext = createContext(false);
export function VisualPreviewProvider({ enabled, children }: {enabled: boolean; children: ReactNode}) {
  return <VisualPreviewContext.Provider value={enabled}>{children}</VisualPreviewContext.Provider>;
}
export function useVisualPreview() {
  return useContext(VisualPreviewContext);
}
