// src/lib/api-helpers.ts
export const toArray = (data: any): any[] =>
  Array.isArray(data) ? data :
  Array.isArray(data?.value) ? data.value :
  Array.isArray(data?.results) ? data.results : [];

export const arr = (data: any): any[] => toArray(data ?? []);
