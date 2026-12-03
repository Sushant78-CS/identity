import { useCallback, useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { GraduationCap, Mail, Plus, RefreshCw, Users } from "lucide-react";

import { studentsService } from "../../features/students/students.service";

import type {
  StudentDetailsResponse,
  StudentListResponse,
} from "../../features/students/students.types";

import StudentStats from "../../features/students/components/StudentStats";
import StudentFilters from "../../features/students/components/StudentFilters";
import StudentTable from "../../features/students/components/StudentTable";
// import StudentDetailsModal from "../../features/students/components/StudentDetailsModal";
import StudentModal from "../../features/students/components/StudentModal";
import StudentFormModal from "../../features/students/components/StudentFormModal";
import { useNavigate } from "react-router-dom";
// import StudentCardGrid from "../../features/students/components/StudentCardGrid";

const PAGE_SIZE = 10;

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | {
          message?: string;
          detail?: string;
          error?: string;
        }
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

export default function Students() {
  const [students, setStudents] = useState<StudentListResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const [resendStudent, setResendStudent] =
    useState<StudentListResponse | null>(null);
  const [resendingStudentId, setResendingStudentId] = useState<number | null>(
    null,
  );
  const [resendError, setResendError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] =
    useState<StudentDetailsResponse | null>(null);

  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState("");

  const [selectedStudent, setSelectedStudent] =
    useState<StudentDetailsResponse | null>(null);

  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const [reloadKey, setReloadKey] = useState(0);

  const refreshStudents = useCallback(() => {
    setReloadKey((current) => current + 1);
  }, []);

  // Fetch students
  useEffect(() => {
    let cancelled = false;

    async function fetchStudents() {
      setLoading(true);
      setError("");

      try {
        const response = await studentsService.getAllStudents({
          page,
          size: PAGE_SIZE,
          search: search || undefined,
          status: status || undefined,
        });

        if (cancelled) return;

        setStudents(response.content ?? []);
        setTotalPages(response.page?.totalPages ?? 0);
        setTotalElements(response.page?.totalElements ?? 0);
      } catch (err) {
        if (cancelled) return;

        setError(getErrorMessage(err));
        setStudents([]);
        setTotalPages(0);
        setTotalElements(0);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchStudents();

    return () => {
      cancelled = true;
    };
  }, [page, search, status, reloadKey]);

  // Search
  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setPage(0);
    setSearch(searchInput.trim());
  };

  // Clear filters
  const handleClearFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setPage(0);
  };

  // View student details
  const handleViewStudent = async (student: StudentListResponse) => {
    setSelectedStudent(null);
    setDetailError("");
    setDetailLoading(true);

    try {
      const response = await studentsService.getStudentById(student.id);
      setSelectedStudent(response);
    } catch (err) {
      setDetailError(getErrorMessage(err));
    } finally {
      setDetailLoading(false);
    }
  };

  // Open empty form for creating a student
  const handleCreateStudent = () => {
    setEditingStudent(null);
    setFormError("");
    setFormOpen(true);
  };

  // Fetch complete student details before editing
  const handleEditStudent = async (student: StudentListResponse) => {
    setFormOpen(false);
    setFormError("");
    setFormLoading(true);

    try {
      const response = await studentsService.getStudentById(student.id);

      setEditingStudent(response);
      setFormOpen(true);
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setFormLoading(false);
    }
  };

  // Called after successful create or update
  const handleFormSuccess = () => {
    setFormOpen(false);
    setEditingStudent(null);
    setSuccessMessage(
      editingStudent
        ? "Student updated successfully."
        : "Student created successfully.",
    );

    refreshStudents();
  };

  const closeDetails = () => {
    setSelectedStudent(null);
    setDetailError("");
  };

  const handleResendActivation = (student: StudentListResponse) => {
    setResendError("");
    setResendStudent(student);
  };

  const confirmResendActivation = async () => {
    if (!resendStudent) return;

    try {
      setResendingStudentId(resendStudent.id);
      setResendError("");

      const response = await studentsService.resendStudentActivation(
        resendStudent.id,
      );

      setSuccessMessage(
        response.message || "Activation email sent successfully.",
      );

      setResendStudent(null);
    } catch (err) {
      setResendError(getErrorMessage(err));
    } finally {
      setResendingStudentId(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-6 pb-8">
      {/* Page header */}
      {/* <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-gray-400">
            <GraduationCap size={14} />
            COLLEGE ADMINISTRATION
            <span>/</span>
            <span className="text-gray-600">Students</span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-gray-950 sm:text-3xl">
            Student management
          </h1>

          <p className="mt-1.5 text-sm text-gray-500">
            View student records, academic information and account status.
          </p>
        </div>
      </div> */}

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

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-gray-400">
            <GraduationCap size={14} />
            COLLEGE ADMINISTRATION
            <span>/</span>
            <span className="text-gray-600">Students</span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-gray-950 sm:text-3xl">
            Student management
          </h1>

          <p className="mt-1.5 text-sm text-gray-500">
            View student records, academic information and account status.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateStudent}
          disabled={formLoading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:opacity-50"
        >
          <Plus size={17} />
          Add student
        </button>
      </div>

      {/* Student statistics */}
      {/* <StudentStats students={students} totalElements={totalElements} /> */}

      {/* Filters */}
      <StudentFilters
        searchInput={searchInput}
        status={status}
        onSearchInputChange={setSearchInput}
        onSearch={handleSearch}
        onStatusChange={(value) => {
          setStatus(value);
          setPage(0);
        }}
        onClear={handleClearFilters}
      />

      {/* Student table */}
      {/* <StudentTable
        students={students}
        loading={loading}
        error={error}
        page={page}
        pageSize={PAGE_SIZE}
        totalPages={totalPages}
        totalElements={totalElements}
        onView={handleViewStudent}
        onEdit={handleEditStudent}
        onResendActivation={handleResendActivation}
        resendingStudentId={resendingStudentId}
        onRefresh={refreshStudents}
        onPageChange={setPage}
        onRetry={refreshStudents}
      /> */}

      <StudentTable
        students={students}
        loading={loading}
        error={error}
        page={page}
        pageSize={PAGE_SIZE}
        totalPages={totalPages}
        totalElements={totalElements}
        onView={(student) => {
          navigate(`/admin/students/${student.id}`);
        }}
        onEdit={handleEditStudent}
        onResendActivation={handleResendActivation}
        resendingStudentId={resendingStudentId}
        onRefresh={refreshStudents}
        onPageChange={setPage}
        onRetry={refreshStudents}
      />

      {/* Loading details */}
      {detailLoading && (
        <StudentModal
          title="Loading student profile"
          onClose={() => setDetailLoading(false)}
        >
          <div className="flex items-center justify-center gap-3 py-8 text-sm text-gray-500">
            <div className="size-5 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900" />
            Loading student details...
          </div>
        </StudentModal>
      )}

      {/* Details error */}
      {detailError && (
        <StudentModal
          title="Unable to load student profile"
          onClose={closeDetails}
        >
          <p role="alert" className="text-sm text-red-700">
            {detailError}
          </p>

          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={closeDetails}
              className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Close
            </button>
          </div>
        </StudentModal>
      )}

      {/* Student details */}
      {/* {selectedStudent && (
        <StudentDetailsModal student={selectedStudent} onClose={closeDetails} />
      )} */}

      {/* Edit student loading */}
      {formLoading && (
        <StudentModal
          title="Loading student"
          onClose={() => setFormLoading(false)}
        >
          <div className="flex items-center justify-center gap-3 py-8 text-sm text-gray-500">
            <div className="size-5 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900" />
            Loading student information...
          </div>
        </StudentModal>
      )}

      {/* Edit student error */}
      {formError && (
        <StudentModal
          title="Unable to edit student"
          onClose={() => setFormError("")}
        >
          <p role="alert" className="text-sm text-red-700">
            {formError}
          </p>
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={() => setFormError("")}
              className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Close
            </button>
          </div>
        </StudentModal>
      )}

      {/* Create / Edit student form */}
      {formOpen && (
        <StudentFormModal
          student={editingStudent}
          onClose={() => {
            setFormOpen(false);
            setEditingStudent(null);
          }}
          onSuccess={handleFormSuccess}
        />
      )}

      {resendStudent && (
        <StudentModal
          title="Resend activation email"
          onClose={() => {
            if (resendingStudentId === null) {
              setResendStudent(null);
              setResendError("");
            }
          }}
        >
          <div className="space-y-4">
            <div className="flex size-12 items-center justify-center rounded-xl bg-gray-100 text-gray-700">
              <Mail size={22} />
            </div>

            <div>
              <p className="text-sm leading-6 text-gray-600">
                Are you sure you want to resend the account activation email to:
              </p>

              <div className="mt-3 rounded-xl border border-gray-200 bg-gray-50 p-3">
                <p className="font-medium text-gray-900">
                  {resendStudent.fullName}
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  {resendStudent.email || "No email address available"}
                </p>
              </div>
            </div>

            {resendError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {resendError}
              </div>
            )}

            <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={resendingStudentId !== null}
                onClick={() => {
                  setResendStudent(null);
                  setResendError("");
                }}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={resendingStudentId !== null || !resendStudent.email}
                onClick={confirmResendActivation}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {resendingStudentId !== null ? (
                  <RefreshCw size={15} className="animate-spin" />
                ) : (
                  <Mail size={15} />
                )}

                {resendingStudentId !== null
                  ? "Sending..."
                  : "Resend activation"}
              </button>
            </div>
          </div>
        </StudentModal>
      )}
    </div>
  );
}
