import * as XLSX from "xlsx";
import type { ExportDataset } from "./exportGeneration";

export const CSV_CONTENT_TYPE = "text/csv;charset=utf-8";
export const XLSX_CONTENT_TYPE =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

function escapeCsvCell(
  value: boolean | number | string | null | undefined,
): string {
  const raw =
    value === null || value === undefined
      ? ""
      : typeof value === "boolean"
        ? value
          ? "TRUE"
          : "FALSE"
        : String(value);

  if (/[",\r\n]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }

  return raw;
}

export function serialiseExportCsv(dataset: ExportDataset): string {
  const header = dataset.columns
    .map((column) => escapeCsvCell(column.header))
    .join(",");
  const rows = dataset.rows.map((row) =>
    dataset.columns
      .map((column) => escapeCsvCell(row[column.key] ?? null))
      .join(","),
  );

  return ["\uFEFF" + header, ...rows].join("\r\n");
}

function sanitiseSheetName(name: string): string {
  const cleaned = name.replace(/[\\/*?:[\]]/g, " ").trim();
  const fallback = cleaned.length > 0 ? cleaned : "Export";

  return fallback.slice(0, 31);
}

export function buildExportXlsxBlob(dataset: ExportDataset): Blob {
  const workbook = XLSX.utils.book_new();
  const sheetRows = [
    dataset.columns.map((column) => column.header),
    ...dataset.rows.map((row) =>
      dataset.columns.map((column) => row[column.key] ?? ""),
    ),
  ];
  const worksheet = XLSX.utils.aoa_to_sheet(sheetRows);
  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    sanitiseSheetName(dataset.fileName.replace(/\.[^.]+$/, "")),
  );

  const arrayBuffer = XLSX.write(workbook, {
    bookType: "xlsx",
    compression: true,
    type: "array",
  });

  return new Blob([arrayBuffer], { type: XLSX_CONTENT_TYPE });
}
