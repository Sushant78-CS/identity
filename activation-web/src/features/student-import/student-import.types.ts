export interface StudentImportRow {
  rowNumber: number;
  studentId: string | null;
  fullName: string | null;
  email: string | null;
  phoneNumber: string | null;
  departmentCode: string | null;
  departmentName: string | null;
  courseCode: string | null;
  courseName: string | null;
  durationYears: number | null;
  admissionYear: number | null;
  academicYear: number | null;
  semester: number | null;
  errors: string[];
}

export interface NewDepartmentPreview {
  code: string;
  name: string;
}

export interface NewCoursePreview {
  departmentCode: string;
  departmentName: string;
  courseCode: string;
  courseName: string;
  durationYears: number;
}

export interface StudentImportPreview {
  importBatchId: number;
  fileName: string;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  newDepartments: NewDepartmentPreview[];
  newCourses: NewCoursePreview[];
  rows: StudentImportRow[];
}

export interface StudentImportConfirmationResponse {
  importBatchId: number;
  importedRows: number;
  invalidRows: number;
  status: string;
  message: string;
}

export type ImportRowFilter = "ALL" | "VALID" | "INVALID";
