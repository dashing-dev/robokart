import { apiRequest } from "../client";
import { endpoints } from "../endpoints";
import { settle, type Result } from "../result";
import type { MyAttendance, MyBatch, MyEnrollment, MyOrder, MyProfile } from "../types/account";
import type { Paginated } from "../types/common";
import { isMockMode } from "@/lib/config/env";

/**
 * Authenticated, per-user reads. Always uncached (revalidate: false) and called from the browser
 * so the session cookie is sent. Every endpoint enforces its own permissions server-side.
 * Payloads are UNVERIFIED (R23).
 */
const read = <T>(path: string) => apiRequest<T>(path, { revalidate: false, retries: 1 });

type Page<T> = { count: number; next: string | null; previous: string | null; results: T[] };
type BackendOrder = Omit<MyOrder, "total"> & { grand_total: string };
type BackendEnrollment = Omit<MyEnrollment, "program_title"> & { program: { slug: string; title: string } };
type BackendBatch = Omit<MyBatch, "program_title" | "starts_on" | "ends_on" | "instructor"> & {
  program: { slug: string; title: string };
  start_date: string | null;
  end_date: string | null;
  instructors: { name: string }[];
};
type BackendAttendance = { date: string; batch_id: string; status: string };

function mapPage<A, B>(page: Page<A>, map: (item: A) => B): Paginated<B> {
  return { ...page, results: page.results.map(map) };
}
function mapOrder(order: BackendOrder): MyOrder {
  const { grand_total, ...rest } = order;
  return { ...rest, total: grand_total };
}

export function listMyOrders(): Promise<Result<Paginated<MyOrder>>> {
  if (isMockMode) return settle(import("../adapters/mock").then((m) => m.mockMyOrders()));
  return settle(read<Page<BackendOrder>>(endpoints.myOrders).then((page) => mapPage(page, mapOrder)));
}

export function getMyOrder(id: string): Promise<Result<MyOrder>> {
  if (isMockMode) return settle(import("../adapters/mock").then((m) => m.mockMyOrder(id)));
  return settle(read<BackendOrder>(endpoints.myOrder(id)).then(mapOrder));
}

export function getMyProfile(): Promise<Result<MyProfile>> {
  if (isMockMode) return settle(import("../adapters/mock").then((m) => m.mockMyProfile()));
  return settle(
    read<{ full_name: string; email: string | null }>(endpoints.myProfile).then((profile) => ({
      display_name: profile.full_name,
      email: profile.email,
    })),
  );
}

export function listMyEnrollments(): Promise<Result<Paginated<MyEnrollment>>> {
  if (isMockMode) return settle(import("../adapters/mock").then((m) => m.mockMyEnrollments()));
  return settle(
    read<Page<BackendEnrollment>>(endpoints.myEnrollments).then((page) =>
      mapPage(page, (item) => ({
        id: item.id,
        program_title: item.program.title,
        status: item.status,
        enrolled_at: item.enrolled_at,
      })),
    ),
  );
}

export function listMyBatches(): Promise<Result<Paginated<MyBatch>>> {
  if (isMockMode) return settle(import("../adapters/mock").then((m) => m.mockMyBatches()));
  return settle(
    read<Page<BackendBatch>>(endpoints.myBatches).then((page) =>
      mapPage(page, (item) => ({
        id: item.id,
        name: item.name,
        program_title: item.program.title,
        starts_on: item.start_date,
        ends_on: item.end_date,
        schedule: item.schedule,
        instructor: item.instructors.map((person) => person.name).join(", ") || null,
      })),
    ),
  );
}

export function listMyAttendance(): Promise<Result<Paginated<MyAttendance>>> {
  if (isMockMode) return settle(import("../adapters/mock").then((m) => m.mockMyAttendance()));
  return settle(
    read<Page<BackendAttendance>>(endpoints.myAttendance).then((page) =>
      mapPage(page, (item) => ({
        id: `${item.batch_id}-${item.date}`,
        batch_name: `Batch ${item.batch_id}`,
        date: item.date,
        status: item.status,
      })),
    ),
  );
}
