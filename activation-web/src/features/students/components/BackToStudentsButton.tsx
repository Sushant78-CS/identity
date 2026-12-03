import { ArrowLeft, GraduationCap } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface Props {
  currentPage?: string;
}

export default function BackToStudentsButton({ currentPage }: Props) {
  const navigate = useNavigate();

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={() => navigate("/admin/students")}
        className="group inline-flex items-center gap-2.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition-all duration-200 hover:border-gray-300 hover:bg-gray-50 hover:shadow-md active:scale-[0.98]"
      >
        <span className="flex size-7 items-center justify-center rounded-lg bg-gray-100 text-gray-600 transition-all duration-200 group-hover:-translate-x-0.5 group-hover:bg-gray-200">
          <ArrowLeft size={16} />
        </span>

        <span>Back to students</span>
      </button>

      {currentPage && (
        <>
          <span className="text-gray-400">/</span>

          <div className="flex items-center gap-2 text-sm">
            <GraduationCap size={16} className="text-gray-400" />
            <span className="font-medium text-gray-900">{currentPage}</span>
          </div>
        </>
      )}
    </div>
  );
}
