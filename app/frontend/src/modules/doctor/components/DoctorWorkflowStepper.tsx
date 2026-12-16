import { Check } from "lucide-react";
import "./DoctorWorkflowStepper.css";

const WORKFLOW_STEPS = [
  "Tiếp nhận",
  "Sinh hiệu",
  "Kết luận",
  "Đơn thuốc / Chuyển tuyến",
  "Hoàn tất",
];

interface DoctorWorkflowStepperProps {
  currentStep: number;
  completedThrough?: number;
}

export default function DoctorWorkflowStepper({ currentStep, completedThrough = currentStep - 1 }: DoctorWorkflowStepperProps) {
  return (
    <ol
      className="doctor-workflow-stepper"
      aria-label={`Tiến trình khám, bước ${currentStep} trên ${WORKFLOW_STEPS.length}`}
    >
      {WORKFLOW_STEPS.map((label, index) => {
        const step = index + 1;
        const isComplete = step <= completedThrough;
        const isCurrent = step === currentStep;
        return (
          <li key={label} className={`doctor-workflow-step${isComplete ? " is-complete" : ""}${isCurrent ? " is-current" : ""}`}
            aria-current={isCurrent ? "step" : undefined}>
            <span className="doctor-workflow-step-number" aria-hidden="true">{isComplete ? <Check size={15} /> : step}</span>
            <span>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
