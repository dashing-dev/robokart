import { apiRequest } from "../client";
import { endpoints } from "../endpoints";
import { settle, type Result } from "../result";
import type { Paginated } from "../types/common";
import type { Program } from "../types/programs";
import { isMockMode } from "@/lib/config/env";

export function listPrograms(): Promise<Result<Paginated<Program>>> {
  if (isMockMode) {
    return settle(import("../adapters/mock").then((m) => m.mockPrograms()));
  }
  return settle(
    apiRequest<Paginated<Program>>(endpoints.programs, { revalidate: 300, tags: ["programs"] }),
  );
}

export function getProgram(slug: string): Promise<Result<Program>> {
  if (isMockMode) {
    return settle(import("../adapters/mock").then((m) => m.mockProgram(slug)));
  }
  return settle(
    apiRequest<Program>(endpoints.program(slug), { revalidate: 300, tags: ["programs"] }),
  );
}
