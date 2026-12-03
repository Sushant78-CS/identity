import { useEffect, useRef, useState } from "react";
import { MoreHorizontal, Eye, Pencil, Mail } from "lucide-react";
import { useNavigate } from "react-router-dom";

import type { StudentListResponse } from "../students.types";
import StudentStatusBadge from "./StudentStatusBadge";

interface Props {
  student: StudentListResponse;
  onEdit: (student: StudentListResponse) => void;
  onResendActivation: (student: StudentListResponse) => void;
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export default function StudentCard({
  student,
  onEdit,
  onResendActivation,
}: Props) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const openProfile = () => {
    navigate(`/admin/students/${student.id}`);
  };

  return (
    <article
      role="link"
      tabIndex={0}
      onClick={openProfile}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openProfile();
        }
      }}
      className="group relative cursor-pointer rounded-2xl border border-gray-200 bg-white p-5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-gray-400"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {student.profileImageUrl ? (
            <img
              src={student.profileImageUrl}
              alt=""
              className="size-12 shrink-0 rounded-xl object-cover"
            />
          ) : (
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-sm font-semibold text-gray-700">
              {getInitials(student.fullName)}
            </div>
          )}

          <div className="min-w-0">
            <h3 className="truncate font-semibold text-gray-900 group-hover:text-black">
              {student.fullName}
            </h3>
            <p className="mt-0.5 truncate text-xs text-gray-500">
              {student.studentId}
            </p>
          </div>
        </div>

        <div ref={menuRef} className="relative shrink-0">
          <button
            type="button"
            aria-label={`Actions for ${student.fullName}`}
            aria-expanded={menuOpen}
            onClick={(event) => {
              event.stopPropagation();
              setMenuOpen((open) => !open);
            }}
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
          >
            <MoreHorizontal size={20} />
          </button>

          {menuOpen && (
            <div
              onClick={(event) => event.stopPropagation()}
              className="absolute right-0 top-11 z-20 w-48 overflow-hidden rounded-xl border border-gray-200 bg-white p-1.5 shadow-xl"
            >
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  openProfile();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50"
              >
                <Eye size={16} />
                View profile
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onEdit(student);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50"
              >
                <Pencil size={16} />
                Edit student
              </button>

              {student.accountStatus === "PENDING_ACTIVATION" && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onResendActivation(student);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50"
                >
                  <Mail size={16} />
                  Resend activation
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 space-y-3 border-t border-gray-100 pt-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-gray-500">Account status</span>
          <StudentStatusBadge status={student.accountStatus} />
        </div>

        <div>
          <p className="text-sm font-medium text-gray-800">
            {student.departmentName || "Department not assigned"}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            {student.courseName || "Course not assigned"}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 text-xs text-gray-500">
          <span>
            {student.academicYear != null
              ? `Year ${student.academicYear}`
              : "Year —"}
            {student.semester != null ? ` · Semester ${student.semester}` : ""}
          </span>
          <span>Admission {student.admissionYear ?? "—"}</span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
        <p className="max-w-[80%] truncate text-xs text-gray-500">
          {student.email || "No email address"}
        </p>
        <Eye
          size={16}
          className="shrink-0 text-gray-400 transition group-hover:translate-x-0.5 group-hover:text-gray-700"
        />
      </div>
    </article>
  );
}
