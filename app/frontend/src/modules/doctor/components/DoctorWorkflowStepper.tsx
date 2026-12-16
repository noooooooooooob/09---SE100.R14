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
    <div
      className="doctor-workflow-stepper"
      role="group"
      aria-label={`Tiến trình khám, bước ${currentStep} trên ${WORKFLOW_STEPS.length}`}
    >
      <div className="doctor-workflow-steps">
        {WORKFLOW_STEPS.map((label, index) => {
          const step = index + 1;
          const isComplete = step <= completedThrough;
          const isCurrent = step === currentStep;
          return (
            <div className="doctor-workflow-step-group" key={label}>
              <div className={`doctor-workflow-step${isComplete ? " is-complete" : ""}${isCurrent ? " is-current" : ""}`} aria-current={isCurrent ? "step" : undefined}>
                <span className="doctor-workflow-step-number">{isComplete ? <Check size={16} strokeWidth={3} /> : step}</span>
                <strong>{label}</strong>
              </div>
              {step < WORKFLOW_STEPS.length && <span className={`doctor-workflow-connector${step <= completedThrough ? " is-complete" : ""}`} aria-hidden="true" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
