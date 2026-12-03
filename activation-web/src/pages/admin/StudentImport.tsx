import { useMemo, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  FileSpreadsheet,
  GraduationCap,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Upload,
  Users,
  X,
} from "lucide-react";

import {
  confirmStudentImport,
  previewStudentImport,
} from "../../features/student-import/student-import.service";

import type {
  ImportRowFilter,
  StudentImportConfirmationResponse,
  StudentImportPreview,
  StudentImportRow,
} from "../../features/student-import/student-import.types";

const isExcelFile = (file: File) => file.name.toLowerCase().endsWith(".xlsx");

const getErrorMessage = (error: unknown): string => {
  const responseMessage = (
    error as {
      response?: {
        data?: {
          message?: string;
          detail?: string;
        };
      };
      message?: string;
    }
  )?.response?.data;

  return (
    responseMessage?.message ||
    responseMessage?.detail ||
    (error as Error)?.message ||
    "Something went wrong. Please try again."
  );
};

export default function StudentImport() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<StudentImportPreview | null>(null);
  const [result, setResult] =
    useState<StudentImportConfirmationResponse | null>(null);

  const [filter, setFilter] = useState<ImportRowFilter>("ALL");

  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  const [error, setError] = useState("");

  const filteredRows = useMemo(() => {
    if (!preview) return [];

    if (filter === "VALID") {
      return preview.rows.filter((row) => row.errors.length === 0);
    }

    if (filter === "INVALID") {
      return preview.rows.filter((row) => row.errors.length > 0);
    }

    return preview.rows;
  }, [preview, filter]);

  const selectFile = (selectedFile: File) => {
    setError("");

    if (!isExcelFile(selectedFile)) {
      setError("Only .xlsx Excel files are supported.");
      return;
    }

    setFile(selectedFile);
    setPreview(null);
    setResult(null);
    setFilter("ALL");
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];

    if (selectedFile) {
      selectFile(selectedFile);
    }

    event.target.value = "";
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    const droppedFile = event.dataTransfer.files?.[0];

    if (droppedFile) {
      selectFile(droppedFile);
    }
  };

  const handlePreview = async () => {
    if (!file) return;

    setIsUploading(true);
    setError("");
    setPreview(null);
    setResult(null);

    try {
      const response = await previewStudentImport(file);
      setPreview(response);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsUploading(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!preview) return;

    setIsConfirming(true);
    setError("");

    try {
      const response = await confirmStudentImport(preview.importBatchId);

      setResult(response);
      setShowConfirmation(false);
    } catch (err) {
      setError(getErrorMessage(err));
      setShowConfirmation(false);
    } finally {
      setIsConfirming(false);
    }
  };

  const resetImport = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    setFilter("ALL");
    setError("");
    setShowConfirmation(false);
  };

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-6 pb-10">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-1 flex items-center gap-2 text-sm text-gray-500">
            <span>Students</span>
            <span>/</span>
            <span className="text-gray-900">Import Students</span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-gray-950">
            Import Students
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Upload student records, review validation and create student
            accounts in bulk.
          </p>
        </div>

        {(preview || result) && (
          <button
            onClick={resetImport}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            <RefreshCw size={16} />
            New import
          </button>
        )}
      </div>

      {/* Steps */}
      <ImportSteps currentStep={result ? 3 : preview ? 2 : 1} />

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <p>{error}</p>
          <button
            onClick={() => setError("")}
            className="ml-auto shrink-0"
            aria-label="Dismiss error"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Completed result */}
      {result ? (
        <ImportResult result={result} onReset={resetImport} />
      ) : preview ? (
        <>
          <PreviewSummary preview={preview} />

          <NewEntities preview={preview} />

          <PreviewTable
            rows={filteredRows}
            filter={filter}
            onFilterChange={setFilter}
            totalRows={preview.totalRows}
          />

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-center">
            <button
              onClick={resetImport}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              <ArrowLeft size={16} />
              Choose another file
            </button>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <p className="text-sm text-gray-500 sm:mr-3">
                {preview.validRows} valid students will be imported.
              </p>

              <button
                onClick={() => setShowConfirmation(true)}
                disabled={preview.validRows === 0}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-gray-950 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Confirm import
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </>
      ) : (
        <UploadSection
          file={file}
          fileInputRef={fileInputRef}
          isDragging={isDragging}
          isUploading={isUploading}
          onFileChange={handleFileChange}
          onDrop={handleDrop}
          onDragEnter={() => setIsDragging(true)}
          onDragLeave={() => setIsDragging(false)}
          onBrowse={() => fileInputRef.current?.click()}
          onRemove={() => setFile(null)}
          onPreview={handlePreview}
        />
      )}

      {/* Confirmation modal */}
      {showConfirmation && preview && (
        <ConfirmationDialog
          preview={preview}
          isConfirming={isConfirming}
          onClose={() => setShowConfirmation(false)}
          onConfirm={handleConfirmImport}
        />
      )}
    </div>
  );
}

/* ---------------------------------------------
   STEP INDICATOR
--------------------------------------------- */

function ImportSteps({ currentStep }: { currentStep: number }) {
  const steps = ["Upload Excel", "Review preview", "Import complete"];

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
      <div className="flex items-center">
        {steps.map((step, index) => {
          const stepNumber = index + 1;
          const completed = currentStep > stepNumber;
          const active = currentStep === stepNumber;

          return (
            <div key={step} className="flex flex-1 items-center last:flex-none">
              <div className="flex items-center gap-2 sm:gap-3">
                <div
                  className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                    completed
                      ? "bg-gray-950 text-white"
                      : active
                        ? "border-2 border-gray-950 bg-white text-gray-950"
                        : "bg-gray-100 text-gray-400"
                  }`}
                >
                  {completed ? <Check size={16} /> : stepNumber}
                </div>

                <span
                  className={`hidden text-sm font-medium sm:block ${
                    active || completed ? "text-gray-950" : "text-gray-400"
                  }`}
                >
                  {step}
                </span>
              </div>

              {index !== steps.length - 1 && (
                <div className="mx-3 h-px flex-1 bg-gray-200 sm:mx-5" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------------------------------------
   UPLOAD SECTION
--------------------------------------------- */

interface UploadSectionProps {
  file: File | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  isDragging: boolean;
  isUploading: boolean;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onDrop: (event: DragEvent<HTMLDivElement>) => void;
  onDragEnter: () => void;
  onDragLeave: () => void;
  onBrowse: () => void;
  onRemove: () => void;
  onPreview: () => void;
}

function UploadSection({
  file,
  fileInputRef,
  isDragging,
  isUploading,
  onFileChange,
  onDrop,
  onDragEnter,
  onDragLeave,
  onBrowse,
  onRemove,
  onPreview,
}: UploadSectionProps) {
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <div className="rounded-xl border border-gray-200 bg-white p-5 sm:p-7">
        <div className="mb-5">
          <h2 className="font-semibold text-gray-950">
            Upload student Excel file
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Select an Excel workbook containing your student records.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx"
          onChange={onFileChange}
          className="hidden"
        />

        <div
          onDrop={onDrop}
          onDragOver={(event) => event.preventDefault()}
          onDragEnter={onDragEnter}
          onDragLeave={onDragLeave}
          className={`flex min-h-[250px] flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 py-10 text-center transition ${
            isDragging
              ? "border-gray-900 bg-gray-100"
              : "border-gray-300 bg-gray-50/70 hover:border-gray-500"
          }`}
        >
          <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-white text-gray-700 shadow-sm">
            <FileSpreadsheet size={28} />
          </div>

          <h3 className="font-medium text-gray-900">
            Drag and drop your Excel file here
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            or browse files from your computer
          </p>

          <button
            type="button"
            onClick={onBrowse}
            className="mt-5 inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-800 transition hover:bg-gray-100"
          >
            <Upload size={16} />
            Browse files
          </button>

          <p className="mt-4 text-xs text-gray-400">Supported format: .xlsx</p>
        </div>

        {file && (
          <div className="mt-5 flex items-center gap-3 rounded-xl border border-gray-200 p-4">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-700">
              <FileSpreadsheet size={22} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-gray-900">
                {file.name}
              </p>
              <p className="mt-0.5 text-xs text-gray-500">
                {(file.size / 1024).toFixed(1)} KB
              </p>
            </div>

            <button
              onClick={onRemove}
              disabled={isUploading}
              className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              aria-label="Remove selected file"
            >
              <X size={18} />
            </button>
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            onClick={onPreview}
            disabled={!file || isUploading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gray-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
          >
            {isUploading ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Validating file...
              </>
            ) : (
              <>
                Preview and validate
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="mb-4 flex items-center gap-2">
            <ShieldCheck size={19} className="text-gray-700" />
            <h3 className="font-semibold text-gray-900">Before uploading</h3>
          </div>

          <ul className="space-y-3 text-sm text-gray-600">
            <li className="flex gap-2">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
              Use an Excel `.xlsx` file.
            </li>
            <li className="flex gap-2">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
              Maximum 5,000 student rows.
            </li>
            <li className="flex gap-2">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
              Keep the required column headers.
            </li>
            <li className="flex gap-2">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
              Review validation errors before confirming.
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-gray-200 bg-gray-50 p-5">
          <h3 className="text-sm font-semibold text-gray-900">
            Import process
          </h3>
          <p className="mt-2 text-sm leading-6 text-gray-600">
            Your file is validated first. You can review valid and invalid
            records before confirming. Only valid records are imported.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------
   PREVIEW SUMMARY
--------------------------------------------- */

function PreviewSummary({ preview }: { preview: StudentImportPreview }) {
  const cards = [
    {
      label: "Total rows",
      value: preview.totalRows,
      icon: Users,
    },
    {
      label: "Valid rows",
      value: preview.validRows,
      icon: CheckCircle2,
    },
    {
      label: "Invalid rows",
      value: preview.invalidRows,
      icon: AlertCircle,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-1">
        <h2 className="font-semibold text-gray-950">Import preview</h2>
        <p className="text-sm text-gray-500">
          Review the validation results for{" "}
          <span className="font-medium text-gray-800">{preview.fileName}</span>
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {cards.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="rounded-xl border border-gray-200 bg-white p-4"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">{label}</p>
              <Icon size={19} className="text-gray-500" />
            </div>
            <p className="mt-3 text-2xl font-semibold tabular-nums text-gray-950">
              {value}
            </p>
          </div>
        ))}
      </div>

      {preview.invalidRows > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <p>
            {preview.invalidRows} rows contain validation errors and will be
            skipped. Review them before confirming the import.
          </p>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------
   NEW DEPARTMENTS AND COURSES
--------------------------------------------- */

function NewEntities({ preview }: { preview: StudentImportPreview }) {
  const hasNewEntities =
    preview.newDepartments.length > 0 || preview.newCourses.length > 0;

  if (!hasNewEntities) {
    return null;
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="mb-4">
        <h2 className="font-semibold text-gray-950">New academic entities</h2>
        <p className="mt-1 text-sm text-gray-500">
          These departments and courses will be created during import.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <div className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-800">
            <Building2 size={17} />
            New departments ({preview.newDepartments.length})
          </div>

          {preview.newDepartments.length > 0 ? (
            <div className="space-y-2">
              {preview.newDepartments.map((department) => (
                <div
                  key={department.code}
                  className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2.5"
                >
                  <span className="text-sm text-gray-800">
                    {department.name}
                  </span>
                  <span className="rounded-md bg-white px-2 py-1 text-xs text-gray-500">
                    {department.code}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400">No new departments.</p>
          )}
        </div>

        <div>
          <div className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-800">
            <GraduationCap size={17} />
            New courses ({preview.newCourses.length})
          </div>

          {preview.newCourses.length > 0 ? (
            <div className="space-y-2">
              {preview.newCourses.map((course) => (
                <div
                  key={`${course.departmentCode}-${course.courseCode}`}
                  className="rounded-lg bg-gray-50 px-3 py-2.5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-gray-800">
                      {course.courseName}
                    </span>
                    <span className="rounded-md bg-white px-2 py-1 text-xs text-gray-500">
                      {course.courseCode}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-gray-500">
                    {course.departmentName} · {course.durationYears} years
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400">No new courses.</p>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------
   PREVIEW TABLE
--------------------------------------------- */

interface PreviewTableProps {
  rows: StudentImportRow[];
  filter: ImportRowFilter;
  onFilterChange: (filter: ImportRowFilter) => void;
  totalRows: number;
}

function PreviewTable({
  rows,
  filter,
  onFilterChange,
  totalRows,
}: PreviewTableProps) {
  const filters: { label: string; value: ImportRowFilter }[] = [
    { label: "All rows", value: "ALL" },
    { label: "Valid", value: "VALID" },
    { label: "Invalid", value: "INVALID" },
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      <div className="flex flex-col justify-between gap-3 border-b border-gray-200 p-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-semibold text-gray-950">Student records</h2>
          <p className="mt-1 text-xs text-gray-500">
            Showing {rows.length} of {totalRows} rows
          </p>
        </div>

        <div className="flex w-fit items-center rounded-lg bg-gray-100 p-1">
          {filters.map((item) => (
            <button
              key={item.value}
              onClick={() => onFilterChange(item.value)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                filter === item.value
                  ? "bg-white text-gray-950 shadow-sm"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1100px] text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-4 py-3 font-medium">Row</th>
              <th className="px-4 py-3 font-medium">Student</th>
              <th className="px-4 py-3 font-medium">Student ID</th>
              <th className="px-4 py-3 font-medium">Department</th>
              <th className="px-4 py-3 font-medium">Course</th>
              <th className="px-4 py-3 font-medium">Academic details</th>
              <th className="px-4 py-3 font-medium">Validation</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {rows.map((row) => {
              const valid = row.errors.length === 0;

              return (
                <tr
                  key={row.rowNumber}
                  className="align-top transition hover:bg-gray-50/70"
                >
                  <td className="px-4 py-4 text-gray-500">{row.rowNumber}</td>

                  <td className="px-4 py-4">
                    <p className="font-medium text-gray-900">
                      {row.fullName || "—"}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {row.email || row.phoneNumber || "No contact details"}
                    </p>
                  </td>

                  <td className="px-4 py-4 font-medium text-gray-700">
                    {row.studentId || "—"}
                  </td>

                  <td className="px-4 py-4">
                    <p className="text-gray-800">{row.departmentName || "—"}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {row.departmentCode || ""}
                    </p>
                  </td>

                  <td className="px-4 py-4">
                    <p className="text-gray-800">{row.courseName || "—"}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {row.courseCode || ""}
                    </p>
                  </td>

                  <td className="px-4 py-4 text-gray-600">
                    <p>Year {row.academicYear ?? "—"}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      Semester {row.semester ?? "—"} · Admission{" "}
                      {row.admissionYear ?? "—"}
                    </p>
                  </td>

                  <td className="max-w-[260px] px-4 py-4">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                        valid
                          ? "bg-gray-100 text-gray-700"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {valid ? (
                        <CheckCircle2 size={13} />
                      ) : (
                        <AlertCircle size={13} />
                      )}
                      {valid ? "Valid" : `${row.errors.length} errors`}
                    </span>

                    {!valid && (
                      <ul className="mt-2 space-y-1">
                        {row.errors.map((message, index) => (
                          <li
                            key={`${row.rowNumber}-${index}`}
                            className="text-xs leading-5 text-red-600"
                          >
                            • {message}
                          </li>
                        ))}
                      </ul>
                    )}
                  </td>
                </tr>
              );
            })}

            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-12 text-center text-sm text-gray-500"
                >
                  No records found for this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------------------------------------
   CONFIRMATION DIALOG
--------------------------------------------- */

interface ConfirmationDialogProps {
  preview: StudentImportPreview;
  isConfirming: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

function ConfirmationDialog({
  preview,
  isConfirming,
  onClose,
  onConfirm,
}: ConfirmationDialogProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isConfirming) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-import-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-gray-100 text-gray-800">
          <Users size={23} />
        </div>

        <h2
          id="confirm-import-title"
          className="text-lg font-semibold text-gray-950"
        >
          Confirm student import
        </h2>

        <p className="mt-2 text-sm leading-6 text-gray-500">
          You are about to import the valid records from{" "}
          <span className="font-medium text-gray-800">{preview.fileName}</span>.
        </p>

        <div className="my-5 space-y-3 rounded-xl bg-gray-50 p-4">
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Students to import</span>
            <span className="font-semibold text-gray-900">
              {preview.validRows}
            </span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Invalid rows to skip</span>
            <span className="font-semibold text-gray-900">
              {preview.invalidRows}
            </span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-gray-500">New departments</span>
            <span className="font-semibold text-gray-900">
              {preview.newDepartments.length}
            </span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-gray-500">New courses</span>
            <span className="font-semibold text-gray-900">
              {preview.newCourses.length}
            </span>
          </div>
        </div>

        <p className="mb-5 text-xs leading-5 text-gray-500">
          Imported student accounts will be created with pending activation
          status. Activation emails are queued when an email address is
          available.
        </p>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            onClick={onClose}
            disabled={isConfirming}
            className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            onClick={onConfirm}
            disabled={isConfirming}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-gray-950 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60"
          >
            {isConfirming ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Importing...
              </>
            ) : (
              <>
                <Check size={16} />
                Confirm and import
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------
   IMPORT RESULT
--------------------------------------------- */

function ImportResult({
  result,
  onReset,
}: {
  result: StudentImportConfirmationResponse;
  onReset: () => void;
}) {
  const successful =
    result.status === "COMPLETED" || result.status === "COMPLETED_WITH_ERRORS";

  return (
    <div className="mx-auto max-w-2xl rounded-xl border border-gray-200 bg-white p-6 text-center sm:p-10">
      <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-gray-100 text-gray-800">
        {successful ? <CheckCircle2 size={34} /> : <AlertCircle size={34} />}
      </div>

      <h2 className="text-xl font-semibold text-gray-950">
        {result.status === "COMPLETED"
          ? "Import completed successfully"
          : result.status === "COMPLETED_WITH_ERRORS"
            ? "Import completed with errors"
            : "Import result"}
      </h2>

      <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-gray-500">
        {result.message}
      </p>

      <div className="my-7 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-gray-50 p-5">
          <p className="text-sm text-gray-500">Imported students</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-gray-950">
            {result.importedRows}
          </p>
        </div>

        <div className="rounded-xl bg-gray-50 p-5">
          <p className="text-sm text-gray-500">Invalid rows</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-gray-950">
            {result.invalidRows}
          </p>
        </div>
      </div>

      <div className="mb-6 rounded-lg border border-gray-200 px-4 py-3 text-left">
        <p className="text-xs text-gray-500">Import batch ID</p>
        <p className="mt-1 font-medium text-gray-900">
          #{result.importBatchId}
        </p>
        <p className="mt-2 text-xs text-gray-500">
          Status: {result.status.replaceAll("_", " ")}
        </p>
      </div>

      <div className="flex flex-col justify-center gap-2 sm:flex-row">
        <button
          onClick={onReset}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <RefreshCw size={16} />
          Start another import
        </button>

        <button
          onClick={() => {
            window.location.href = "/admin/students";
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-gray-950 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800"
        >
          View students
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
