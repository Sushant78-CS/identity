import { useEffect, useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import { Loader2 } from "lucide-react";

import StudentModal from "./StudentModal";
import { studentsService } from "../students.service";

import type {
  CourseOption,
  CreateStudentRequest,
  DepartmentOption,
  StudentDetailsResponse,
  UpdateStudentRequest,
} from "../students.types";

interface Props {
  student?: StudentDetailsResponse | null;
  onClose: () => void;
  onSuccess: () => void;
}

const fieldClass =
  "w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-gray-400 focus:ring-2 focus:ring-gray-100 disabled:cursor-not-allowed disabled:bg-gray-50";

const labelClass = "mb-1.5 block text-sm font-medium text-gray-700";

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
      "Unable to save student. Please try again."
    );
  }

  return error instanceof Error
    ? error.message
    : "Unable to save student. Please try again.";
}

export default function StudentFormModal({
  student,
  onClose,
  onSuccess,
}: Props) {
  const isEditing = Boolean(student);
  const enrollment = student?.currentEnrollment;

  // Dropdown data
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);

  // Loading states
  const [loadingDepartments, setLoadingDepartments] = useState(true);
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form error
  const [error, setError] = useState("");

  // Personal information
  const [studentId, setStudentId] = useState(student?.studentId ?? "");
  const [fullName, setFullName] = useState(student?.fullName ?? "");
  const [email, setEmail] = useState(student?.email ?? "");
  const [phoneNumber, setPhoneNumber] = useState(student?.phoneNumber ?? "");
  const [admissionYear, setAdmissionYear] = useState(
    student?.admissionYear?.toString() ?? "",
  );

  // Academic information
  // Existing IDs are used directly when editing.
  const [departmentId, setDepartmentId] = useState(
    enrollment?.departmentId?.toString() ?? "",
  );

  const [courseId, setCourseId] = useState(
    enrollment?.courseId?.toString() ?? "",
  );

  const [academicYear, setAcademicYear] = useState(
    enrollment?.academicYear?.toString() ?? "",
  );

  const [semester, setSemester] = useState(
    enrollment?.semester?.toString() ?? "",
  );

  const [startDate, setStartDate] = useState(enrollment?.startDate ?? "");

  // Fetch departments when the modal opens.
  useEffect(() => {
    let cancelled = false;

    const loadDepartments = async () => {
      try {
        setLoadingDepartments(true);
        setError("");

        const data = await studentsService.getDepartments();

        if (!cancelled) {
          setDepartments(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (!cancelled) {
          setLoadingDepartments(false);
        }
      }
    };

    loadDepartments();

    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch courses whenever the department changes.
  // Do not clear courseId here: the edit form already has its existing ID.
  useEffect(() => {
    let cancelled = false;

    if (!departmentId) {
      setCourses([]);
      setLoadingCourses(false);
      return;
    }

    const loadCourses = async () => {
      try {
        setLoadingCourses(true);
        setError("");
        setCourses([]);

        const data = await studentsService.getCoursesByDepartment(
          Number(departmentId),
        );

        if (cancelled) return;

        setCourses(data);

        // Make sure the existing course belongs to this department.
        if (
          courseId &&
          !data.some((course) => course.id === Number(courseId))
        ) {
          setCourseId("");
          setAcademicYear("");
          setSemester("");
        }
      } catch (err) {
        if (!cancelled) {
          setCourses([]);
          setError(getErrorMessage(err));
        }
      } finally {
        if (!cancelled) {
          setLoadingCourses(false);
        }
      }
    };

    loadCourses();

    return () => {
      cancelled = true;
    };
  }, [departmentId]);

  // Selected course
  const selectedCourse = useMemo(
    () => courses.find((course) => course.id === Number(courseId)),
    [courses, courseId],
  );

  const durationYears = selectedCourse?.durationYears ?? 0;

  // Academic year options depend on course duration.
  const academicYears = Array.from(
    { length: durationYears },
    (_, index) => index + 1,
  );

  // Assumes two semesters per academic year.
  const semesters = Array.from(
    { length: durationYears * 2 },
    (_, index) => index + 1,
  );

  // Department selection
  const handleDepartmentChange = (value: string) => {
    setDepartmentId(value);
    setCourseId("");
    setAcademicYear("");
    setSemester("");
    setError("");
  };

  // Course selection
  const handleCourseChange = (value: string) => {
    setCourseId(value);
    setAcademicYear("");
    setSemester("");
    setError("");
  };

  // Submit form
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!studentId.trim() || !fullName.trim()) {
      setError("Student ID and full name are required.");
      return;
    }

    if (!admissionYear || Number(admissionYear) < 1900) {
      setError("Please enter a valid admission year.");
      return;
    }

    if (!departmentId) {
      setError("Please select a department.");
      return;
    }

    if (!selectedCourse) {
      setError("Please select a valid course.");
      return;
    }

    if (
      !academicYear ||
      Number(academicYear) < 1 ||
      Number(academicYear) > durationYears
    ) {
      setError("Please select a valid academic year.");
      return;
    }

    if (
      !semester ||
      Number(semester) < 1 ||
      Number(semester) > durationYears * 2
    ) {
      setError("Please select a valid semester.");
      return;
    }

    const commonPayload = {
      studentId: studentId.trim(),
      fullName: fullName.trim(),
      email: email.trim() || null,
      phoneNumber: phoneNumber.trim() || null,
      admissionYear: Number(admissionYear),
      departmentId: Number(departmentId),
      courseId: Number(courseId),
      academicYear: Number(academicYear),
      semester: Number(semester),
    };

    try {
      setSaving(true);

      if (student) {
        const payload: UpdateStudentRequest = commonPayload;

        await studentsService.updateStudent(student.id, payload);
      } else {
        const payload: CreateStudentRequest = {
          ...commonPayload,
          startDate: startDate || null,
        };

        await studentsService.createStudent(payload);
      }

      onSuccess();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <StudentModal
      title={isEditing ? "Edit student" : "Add new student"}
      onClose={saving ? () => {} : onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <p className="text-sm text-gray-500">
            {isEditing
              ? "Update the student's personal and academic information."
              : "Enter the student's personal and academic information to create an account."}
          </p>
        </div>

        {/* Error message */}
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {/* Personal information */}
        <section>
          <h3 className="mb-3 text-sm font-semibold text-gray-900">
            Personal information
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Student ID *</label>
              <input
                required
                maxLength={50}
                value={studentId}
                onChange={(event) => setStudentId(event.target.value)}
                placeholder="e.g. TCET2026001"
                disabled={saving}
                className={fieldClass}
              />
            </div>

            <div>
              <label className={labelClass}>Full name *</label>
              <input
                required
                maxLength={150}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Enter full name"
                disabled={saving}
                className={fieldClass}
              />
            </div>

            <div>
              <label className={labelClass}>Email address</label>
              <input
                type="email"
                maxLength={150}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="student@example.com"
                disabled={saving}
                className={fieldClass}
              />
            </div>

            <div>
              <label className={labelClass}>Phone number</label>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(event) => setPhoneNumber(event.target.value)}
                placeholder="+919876543210"
                pattern="^$|^\+?[0-9]{10,15}$"
                title="Enter 10 to 15 digits, optionally starting with +"
                disabled={saving}
                className={fieldClass}
              />
            </div>

            <div>
              <label className={labelClass}>Admission year *</label>
              <input
                type="number"
                required
                min={1900}
                max={9999}
                value={admissionYear}
                onChange={(event) => setAdmissionYear(event.target.value)}
                placeholder="e.g. 2026"
                disabled={saving}
                className={fieldClass}
              />
            </div>

            {!isEditing && (
              <div>
                <label className={labelClass}>Start date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  disabled={saving}
                  className={fieldClass}
                />
              </div>
            )}
          </div>
        </section>

        {/* Academic information */}
        <section className="border-t border-gray-100 pt-5">
          <h3 className="mb-3 text-sm font-semibold text-gray-900">
            Academic information
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* Department */}
            <div>
              <label className={labelClass}>Department *</label>
              <select
                required
                value={departmentId}
                onChange={(event) => handleDepartmentChange(event.target.value)}
                disabled={loadingDepartments || saving}
                className={fieldClass}
              >
                <option value="">
                  {loadingDepartments
                    ? "Loading departments..."
                    : "Select department"}
                </option>

                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name} ({department.code})
                  </option>
                ))}
              </select>
            </div>

            {/* Course */}
            <div>
              <label className={labelClass}>Course *</label>
              <select
                required
                value={courseId}
                onChange={(event) => handleCourseChange(event.target.value)}
                disabled={
                  !departmentId ||
                  loadingCourses ||
                  courses.length === 0 ||
                  saving
                }
                className={fieldClass}
              >
                <option value="">
                  {loadingCourses ? "Loading courses..." : "Select course"}
                </option>

                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.name} ({course.durationYears} years)
                  </option>
                ))}
              </select>
            </div>

            {/* Academic year */}
            <div>
              <label className={labelClass}>Academic year *</label>
              <select
                required
                value={academicYear}
                onChange={(event) => setAcademicYear(event.target.value)}
                disabled={!selectedCourse || saving}
                className={fieldClass}
              >
                <option value="">Select academic year</option>

                {academicYears.map((year) => (
                  <option key={year} value={year}>
                    Year {year}
                  </option>
                ))}
              </select>
            </div>

            {/* Semester */}
            <div>
              <label className={labelClass}>Semester *</label>
              <select
                required
                value={semester}
                onChange={(event) => setSemester(event.target.value)}
                disabled={!selectedCourse || saving}
                className={fieldClass}
              >
                <option value="">Select semester</option>

                {semesters.map((value) => (
                  <option key={value} value={value}>
                    Semester {value}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedCourse && (
            <p className="mt-3 text-xs text-gray-500">
              {selectedCourse.name} · {durationYears} academic years ·{" "}
              {durationYears * 2} semesters
            </p>
          )}
        </section>

        {/* Actions */}
        <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={
              saving ||
              loadingDepartments ||
              loadingCourses ||
              loadingDepartments ||
              !departments.length
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving && <Loader2 size={16} className="animate-spin" />}

            {saving
              ? "Saving..."
              : isEditing
                ? "Save changes"
                : "Create student"}
          </button>
        </div>
      </form>
    </StudentModal>
  );
}
