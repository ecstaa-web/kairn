import type { Locale } from "../config";
import { fr, type Dict } from "./fr";
import { en } from "./en";
import { it } from "./it";

export type { Dict };
export const DICTS: Record<Locale, Dict> = { fr, en, it };
