"use client";

import { createContext, useContext, useState } from "react";

/* The first option (usually colour) chosen in the picker, shared with the gallery so it can
   show that colour's photos. `preview` is what the gallery shows before anything is chosen. */
type Ctx = { option1: string | null; setOption1: (v: string | null) => void; preview: string | null };
const OptionCtx = createContext<Ctx>({ option1: null, setOption1: () => {}, preview: null });

export function OptionProvider({ preview, children }: { preview: string | null; children: React.ReactNode }) {
  const [option1, setOption1] = useState<string | null>(null);
  return <OptionCtx.Provider value={{ option1, setOption1, preview }}>{children}</OptionCtx.Provider>;
}

export const useOption = () => useContext(OptionCtx);
