import { api } from "../../services/api";

import type {
  StudentImportPreview,
  StudentImportConfirmationResponse,
} from "./student-import.types";

export const previewStudentImport = async (
  file: File,
): Promise<StudentImportPreview> => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await api.post<StudentImportPreview>(
    "/api/college-admin/student-imports/preview",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      timeout: 60000,
    },
  );

  return response.data;
};

export const confirmStudentImport = async (
  batchId: number,
): Promise<StudentImportConfirmationResponse> => {
  const response = await api.post<StudentImportConfirmationResponse>(
    `/api/college-admin/student-imports/${batchId}/confirm`,
  );

  return response.data;
};
