import { useEffect, useRef, useState } from "react";
import {
  Eye,
  MoreHorizontal,
  Pencil,
  Mail,
  RefreshCw,
  Users,
} from "lucide-react";

import type { StudentListResponse } from "../students.types";
import StudentStatusBadge from "./StudentStatusBadge";
import { createPortal } from "react-dom";

interface Props {
  students: StudentListResponse[];
  loading: boolean;
  error: string;
  page: number;
  pageSize: number;
  totalPages: number;
  totalElements: number;
  onView: (student: StudentListResponse) => void;
  onEdit: (student: StudentListResponse) => void;
  onResendActivation: (student: StudentListResponse) => void;
  resendingStudentId?: number | null;
  onRefresh: () => void;
  onPageChange: (page: number) => void;
  onRetry: () => void;
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

interface StudentRowProps {
  student: StudentListResponse;
  resendingStudentId?: number | null;
  onView: (student: StudentListResponse) => void;
  onEdit: (student: StudentListResponse) => void;
  onResendActivation: (student: StudentListResponse) => void;
}

function StudentRow({
  student,
  resendingStudentId,
  onView,
  onEdit,
  onResendActivation,
}: StudentRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState<{
    top: number;
    right: number;
  } | null>(null);

  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const isPending = student.accountStatus === "PENDING_ACTIVATION";
  const isResending = resendingStudentId === student.id;

  const closeMenu = () => {
    setMenuOpen(false);
    setMenuPosition(null);
  };

  const toggleMenu = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();

    if (menuOpen) {
      closeMenu();
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();

    // Approximate height based on the available actions.
    const menuHeight = isPending ? 150 : 104;
    const menuWidth = 192;
    const spacing = 8;

    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < menuHeight + spacing;

    let top = openUpward
      ? rect.top - menuHeight - spacing
      : rect.bottom + spacing;

    // Keep the dropdown inside the viewport.
    top = Math.max(8, Math.min(top, window.innerHeight - menuHeight - 8));

    const right = Math.max(
      8,
      Math.min(
        window.innerWidth - rect.right,
        window.innerWidth - menuWidth - 8,
      ),
    );

    setMenuPosition({ top, right });
    setMenuOpen(true);
  };

  useEffect(() => {
    if (!menuOpen) return;

    const handleOutsideClick = (event: PointerEvent) => {
      const target = event.target as Node;

      if (
        !buttonRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        closeMenu();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMenu();
    };

    // Close on scroll so the fixed menu never becomes detached
    // from its original three-dot button.
    const handleScroll = () => closeMenu();

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    window.addEventListener("scroll", handleScroll, true);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [menuOpen]);

  return (
    <tr
      onClick={() => onView(student)}
      onKeyDown={(event) => {
        if (event.key === "Enter") onView(student);
      }}
      tabIndex={0}
      className="group cursor-pointer border-b border-gray-100 transition-colors hover:bg-gray-50/80 focus:bg-gray-50 focus:outline-none"
    >
      {/* Student */}
      <td className="whitespace-nowrap px-4 py-3">
        <div className="flex items-center gap-3">
          {student.profileImageUrl ? (
            <img
              src={student.profileImageUrl}
              alt=""
              className="size-9 shrink-0 rounded-lg object-cover"
            />
          ) : (
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-xs font-semibold text-gray-700">
              {getInitials(student.fullName)}
            </div>
          )}

          <div className="min-w-0">
            <p className="max-w-48 truncate text-sm font-medium text-gray-900">
              {student.fullName}
            </p>
            <p className="mt-0.5 max-w-48 truncate text-xs text-gray-500">
              {student.email || "No email"}
            </p>
          </div>
        </div>
      </td>

      {/* Student ID */}
      <td className="whitespace-nowrap px-4 py-3">
        <span className="font-mono text-xs font-medium text-gray-700">
          {student.studentId}
        </span>
      </td>

      {/* Department */}
      <td className="max-w-40 px-4 py-3">
        <span className="block truncate text-sm text-gray-700">
          {student.departmentName || "—"}
        </span>
      </td>

      {/* Course */}
      <td className="max-w-44 px-4 py-3">
        <span className="block truncate text-sm text-gray-700">
          {student.courseName || "—"}
        </span>
      </td>

      {/* Academic details */}
      <td className="whitespace-nowrap px-4 py-3">
        <p className="text-sm text-gray-700">
          {student.academicYear != null ? `Year ${student.academicYear}` : "—"}
        </p>
        <p className="mt-0.5 text-xs text-gray-500">
          {student.semester != null ? `Semester ${student.semester}` : "—"}
        </p>
      </td>

      {/* Status */}
      <td className="whitespace-nowrap px-4 py-3">
        <StudentStatusBadge status={student.accountStatus} />
      </td>

      {/* Admission year */}
      <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
        {student.admissionYear ?? "—"}
      </td>

      {/* Actions */}
      <td className="px-4 py-3 text-right">
        <button
          ref={buttonRef}
          type="button"
          aria-label={`Actions for ${student.fullName}`}
          aria-expanded={menuOpen}
          onClick={toggleMenu}
          className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-200/70 hover:text-gray-900"
        >
          <MoreHorizontal size={19} />
        </button>

        {/* Render outside the table to avoid overflow clipping */}
        {menuOpen &&
          menuPosition &&
          createPortal(
            <div
              ref={menuRef}
              style={{
                position: "fixed",
                top: menuPosition.top,
                right: menuPosition.right,
                width: 192,
                zIndex: 9999,
              }}
              className="rounded-xl border border-gray-200 bg-white p-1.5 text-left shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  onView(student);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
              >
                <Eye size={16} />
                View profile
              </button>

              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  onEdit(student);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
              >
                <Pencil size={16} />
                Edit student
              </button>

              {isPending && (
                <>
                  <div className="my-1 border-t border-gray-100" />

                  <button
                    type="button"
                    disabled={resendingStudentId != null}
                    onClick={() => {
                      closeMenu();
                      onResendActivation(student);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isResending ? (
                      <RefreshCw size={16} className="animate-spin" />
                    ) : (
                      <Mail size={16} />
                    )}
                    Resend activation
                  </button>
                </>
              )}
            </div>,
            document.body,
          )}
      </td>
    </tr>
  );
}

export default function StudentTable({
  students,
  loading,
  error,
  page,
  pageSize,
  totalPages,
  totalElements,
  onView,
  onEdit,
  onResendActivation,
  resendingStudentId,
  onRefresh,
  onPageChange,
  onRetry,
}: Props) {
  const start = totalElements === 0 ? 0 : page * pageSize + 1;
  const end = Math.min((page + 1) * pageSize, totalElements);

  return (
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
      {/* Table header */}
      <div className="flex flex-col justify-between gap-3 border-b border-gray-100 px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-semibold text-gray-900">Student directory</h2>
          <p className="mt-1 text-xs text-gray-500">
            {totalElements.toLocaleString("en-IN")} student
            {totalElements === 1 ? "" : "s"} found
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="m-4 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="self-start rounded-lg bg-white px-3 py-2 text-sm font-medium text-red-700 ring-1 ring-red-200 hover:bg-red-100"
          >
            Try again
          </button>
        </div>
      )}

      {/* Compact table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1050px] border-collapse text-left">
          <thead className="bg-gray-50">
            <tr className="border-b border-gray-100">
              {[
                "Student",
                "Student ID",
                "Department",
                "Course",
                "Academic details",
                "Status",
                "Admission",
                "Actions",
              ].map((heading) => (
                <th
                  key={heading}
                  className={`whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-gray-500 ${
                    heading === "Actions" ? "text-right" : ""
                  }`}
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {loading ? (
              Array.from({ length: 7 }).map((_, index) => (
                <tr key={index} className="border-b border-gray-100">
                  {Array.from({ length: 8 }).map((__, cell) => (
                    <td key={cell} className="px-4 py-4">
                      <div className="h-4 animate-pulse rounded bg-gray-100" />
                    </td>
                  ))}
                </tr>
              ))
            ) : students.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-5 py-16 text-center">
                  <div className="mx-auto flex size-11 items-center justify-center rounded-xl bg-gray-100 text-gray-500">
                    <Users size={21} />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-gray-900">
                    No students found
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Try changing your search or filters.
                  </p>
                </td>
              </tr>
            ) : (
              students.map((student) => (
                <StudentRow
                  key={student.id}
                  student={student}
                  resendingStudentId={resendingStudentId}
                  onView={onView}
                  onEdit={onEdit}
                  onResendActivation={onResendActivation}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col justify-between gap-3 border-t border-gray-100 px-5 py-3.5 sm:flex-row sm:items-center">
        <p className="text-xs text-gray-500">
          Showing{" "}
          <span className="font-medium text-gray-700">
            {start}–{end}
          </span>{" "}
          of{" "}
          <span className="font-medium text-gray-700">
            {totalElements.toLocaleString("en-IN")}
          </span>{" "}
          students
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page === 0 || loading}
            onClick={() => onPageChange(page - 1)}
            className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>

          <span className="min-w-16 text-center text-xs text-gray-500">
            Page {totalPages === 0 ? 0 : page + 1} of {totalPages}
          </span>

          <button
            type="button"
            disabled={page + 1 >= totalPages || loading}
            onClick={() => onPageChange(page + 1)}
            className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
