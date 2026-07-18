// The agent's tools in a fixed order: the order is part of the cached prompt prefix.
import type { Tool } from "../types";
import { checkDocuments } from "./check-documents";
import { findSchemes } from "./find-schemes";
import { getScheme } from "./get-scheme";
import { searchSchemeInfo } from "./search-scheme-info";
import { updateProfile } from "./update-profile";

export const TOOLS = [updateProfile, findSchemes, searchSchemeInfo, getScheme, checkDocuments] as unknown as Tool[];

export { checkDocuments, findSchemes, getScheme, searchSchemeInfo, updateProfile };
