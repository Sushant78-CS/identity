import { useEffect, useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import {
  ArrowLeft,
  CalendarDays,
  GraduationCap,
  Mail,
  Pencil,
  Phone,
  RefreshCw,
  UserRound,
} from "lucide-react";

import { studentsService } from "../../features/students/students.service";
import type { StudentDetailsResponse } from "../../features/students/students.types";

import StudentStatusBadge from "../../features/students/components/StudentStatusBadge";
import StudentFormModal from "../../features/students/components/StudentFormModal";
import StudentModal from "../../features/students/components/StudentModal";
import BackToStudentsButton from "../../features/students/components/BackToStudentsButton";

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; detail?: string; error?: string }
      | undefined;

    return (
      data?.message ||
      data?.detail ||
      data?.error ||
      error.message ||
      "Something went wrong. Please try again."
    );
  }

  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function Detail({
  label,
  value,
  icon,
}: {
  label: string;
  value?: string | number | null;
  icon?: ReactNode;
}) {
  return (
    <div className="flex gap-3">
      {icon && (
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-500">
          {icon}
        </div>
      )}
      <div className="min-w-0">
        <p className="text-xs text-gray-500">{label}</p>
        <p className="mt-1 break-words text-sm font-medium text-gray-900">
          {value ?? "—"}
        </p>
      </div>
    </div>
  );
}

export default function StudentDetails() {
  const { studentId } = useParams();
  const navigate = useNavigate();

  const [student, setStudent] = useState<StudentDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [resendOpen, setResendOpen] = useState(false);
  const [resending, setResending] = useState(false);
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadStudent() {
      if (!studentId || !/^\d+$/.test(studentId)) {
        setError("Invalid student ID.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const response = await studentsService.getStudentById(
          Number(studentId),
        );

        if (!cancelled) setStudent(response);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadStudent();
    return () => {
      cancelled = true;
    };
  }, [studentId, reloadKey]);

  const handleResend = async () => {
    if (!student) return;

    setResending(true);
    setActionError("");

    try {
      const response = await studentsService.resendStudentActivation(
        student.id,
      );
      setSuccessMessage(
        response.message || "Activation email sent successfully.",
      );
      setResendOpen(false);
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-gray-500">
        <RefreshCw size={18} className="animate-spin" />
        Loading student profile...
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate("/admin/students")}
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft size={17} />
          Back to students
        </button>

        <div className="rounded-2xl border border-red-200 bg-white p-6">
          <p className="font-semibold text-gray-900">Unable to load student</p>
          <p className="mt-1 text-sm text-red-700">
            {error || "Student record not found."}
          </p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-4 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const enrollment = student.currentEnrollment;

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-8">
      {/* <button
        type="button"
        onClick={() => navigate("/admin/students")}
        className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-gray-900"
      >
        <ArrowLeft size={17} />
        Back to students
      </button> */}
      <BackToStudentsButton />

      {successMessage && (
        <div className="flex items-center justify-between rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          <p>{successMessage}</p>
          <button
            type="button"
            onClick={() => setSuccessMessage("")}
            className="font-medium hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-4">
            {student.profileImageUrl ? (
              <img
                src={student.profileImageUrl}
                alt=""
                className="size-16 shrink-0 rounded-2xl object-cover"
              />
            ) : (
              <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-gray-100 text-xl font-semibold text-gray-700">
                {student.fullName
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((part) => part[0]?.toUpperCase())
                  .join("")}
              </div>
            )}

            <div className="min-w-0">
              <h1 className="truncate text-xl font-semibold tracking-tight text-gray-950 sm:text-2xl">
                {student.fullName}
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Student ID: {student.studentId}
              </p>
              <div className="mt-2">
                <StudentStatusBadge status={student.accountStatus} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              <Pencil size={16} />
              Edit student
            </button>

            {student.accountStatus === "PENDING_ACTIVATION" && (
              <button
                type="button"
                onClick={() => {
                  setActionError("");
                  setResendOpen(true);
                }}
                disabled={!student.email}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Mail size={16} />
                Resend activation
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-gray-100 text-gray-600">
            <UserRound size={19} />
          </div>
          <div>
            <h2 className="font-semibold text-gray-900">
              Personal information
            </h2>
            <p className="text-xs text-gray-500">
              Student contact and identity details
            </p>
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <Detail label="Full name" value={student.fullName} />
          <Detail label="Student ID" value={student.studentId} />
          <Detail
            label="Email address"
            value={student.email}
            icon={<Mail size={17} />}
          />
          <Detail
            label="Phone number"
            value={student.phoneNumber}
            icon={<Phone size={17} />}
          />
          <Detail label="Admission year" value={student.admissionYear} />
          <Detail label="Account status" value={student.accountStatus} />
        </div>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-gray-100 text-gray-600">
            <GraduationCap size={20} />
          </div>
          <div>
            <h2 className="font-semibold text-gray-900">Academic enrollment</h2>
            <p className="text-xs text-gray-500">
              Current department and course details
            </p>
          </div>
        </div>

        {enrollment ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <Detail label="Department" value={enrollment.departmentName} />
            <Detail label="Course" value={enrollment.courseName} />
            <Detail
              label="Academic year"
              value={
                enrollment.academicYear != null
                  ? `Year ${enrollment.academicYear}`
                  : null
              }
            />
            <Detail
              label="Semester"
              value={
                enrollment.semester != null
                  ? `Semester ${enrollment.semester}`
                  : null
              }
            />
            <Detail label="Enrollment status" value={enrollment.status} />
            <Detail label="Enrollment ID" value={enrollment.id} />
            <Detail
              label="Start date"
              value={formatDate(enrollment.startDate)}
              icon={<CalendarDays size={17} />}
            />
            <Detail
              label="End date"
              value={formatDate(enrollment.endDate)}
              icon={<CalendarDays size={17} />}
            />
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-10 text-center">
            <GraduationCap size={24} className="mx-auto text-gray-400" />
            <p className="mt-3 text-sm font-medium text-gray-800">
              No current enrollment
            </p>
            <p className="mt-1 text-xs text-gray-500">
              This student does not currently have an enrollment record.
            </p>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
        <h2 className="font-semibold text-gray-900">Account information</h2>
        <div className="mt-5 grid gap-6 sm:grid-cols-2">
          <Detail
            label="Account created"
            value={formatDate(student.createdAt)}
          />
          <Detail label="Last updated" value={formatDate(student.updatedAt)} />
        </div>
      </section>

      {formOpen && (
        <StudentFormModal
          student={student}
          onClose={() => setFormOpen(false)}
          onSuccess={() => {
            setFormOpen(false);
            setSuccessMessage("Student updated successfully.");
            setReloadKey((key) => key + 1);
          }}
        />
      )}

      {resendOpen && (
        <StudentModal
          title="Resend activation email"
          onClose={() => {
            if (!resending) setResendOpen(false);
          }}
        >
          <div className="space-y-4">
            <p className="text-sm leading-6 text-gray-600">
              Send a new account activation email to{" "}
              <span className="font-medium text-gray-900">{student.email}</span>
              ?
            </p>

            {actionError && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {actionError}
              </p>
            )}

            <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={resending}
                onClick={() => setResendOpen(false)}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resending}
                onClick={handleResend}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
              >
                {resending && <RefreshCw size={15} className="animate-spin" />}
                {resending ? "Sending..." : "Confirm resend"}
              </button>
            </div>
          </div>
        </StudentModal>
      )}
    </div>
  );
}
