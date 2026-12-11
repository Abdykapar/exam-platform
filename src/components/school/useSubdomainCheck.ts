"use client";
import { useEffect, useState } from "react";
import { api, type SubdomainCheck } from "@/lib/api";

/** A subdomain suggestion from the school name (Latin letters and digits only). */
export const suggestSubdomain = (name: string) =>
  name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 31);

/** Live availability of the subdomain, checked shortly after typing stops. */
export function useSubdomainCheck(value: string, enabled = true) {
  const [state, setState] = useState<{ value: string; result: SubdomainCheck | null }>({ value: "", result: null });
  useEffect(() => {
    if (!enabled || !value) return;
    let stale = false;
    const timer = setTimeout(() => {
      api.schools.checkSubdomain(value)
        .then(res => { if (!stale) setState({ value, result: res.data }); })
        .catch(() => { if (!stale) setState({ value, result: null }); });
    }, 400);
    return () => { stale = true; clearTimeout(timer); };
  }, [value, enabled]);
  return {
    result: state.value === value ? state.result : null,
    checking: enabled && !!value && state.value !== value,
  };
}
