import { api } from "../../services/api";

import type {
  StudentDetailsResponse,
  StudentPageResponse,
  StudentQueryParams,
  DepartmentOption,
  CourseOption,
  CreateStudentRequest,
  UpdateStudentRequest,
  ResendStudentActivationResponse,
} from "./students.types";

export const studentsService = {
  async getAllStudents(
    params: StudentQueryParams,
  ): Promise<StudentPageResponse> {
    const response = await api.get<StudentPageResponse>(
      "/api/college-admin/students",
      {
        params: {
          page: params.page,
          size: params.size,
          ...(params.search ? { search: params.search } : {}),
          ...(params.status ? { status: params.status } : {}),
        },
      },
    );

    console.log("Students API response:", response.data);

    return response.data;
  },

  async getStudentById(studentId: number): Promise<StudentDetailsResponse> {
    const response = await api.get<StudentDetailsResponse>(
      `/api/college-admin/students/${studentId}`,
    );

    return response.data;
  },

  async createStudent(
    payload: CreateStudentRequest,
  ): Promise<StudentDetailsResponse> {
    const response = await api.post<StudentDetailsResponse>(
      "/api/college-admin/students",
      payload,
    );

    return response.data;
  },

  async updateStudent(
    studentId: number,
    payload: UpdateStudentRequest,
  ): Promise<StudentDetailsResponse> {
    const response = await api.put<StudentDetailsResponse>(
      `/api/college-admin/students/${studentId}`,
      payload,
    );

    return response.data;
  },

  async resendStudentActivation(
    studentId: number,
  ): Promise<ResendStudentActivationResponse> {
    const response = await api.post<ResendStudentActivationResponse>(
      `/api/college-admin/students/${studentId}/resend-activation`,
    );

    return response.data;
  },

  async getDepartments(): Promise<DepartmentOption[]> {
    const response = await api.get<DepartmentOption[]>(
      "/api/college-admin/departments",
    );

    return response.data;
  },

  async getCoursesByDepartment(departmentId: number): Promise<CourseOption[]> {
    const response = await api.get<CourseOption[]>(
      `/api/college-admin/departments/${departmentId}/courses`,
    );

    return response.data;
  },
};
