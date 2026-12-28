import { Check } from "lucide-react";
import "./DoctorWorkflowStepper.css";

const WORKFLOW_STEPS = [
  "Tiếp nhận",
  "Sinh hiệu",
  "Kết luận",
  "Đơn thuốc / Chuyển tuyến",
  "Hoàn tất",
];

export interface DoctorWorkflowNavigation {
  completedThrough?: number;
  maxAccessibleStep?: number;
  onStepSelect?: (step: number) => void;
}

interface DoctorWorkflowStepperProps extends DoctorWorkflowNavigation {
  currentStep: number;
}

export default function DoctorWorkflowStepper({
  currentStep,
  completedThrough = currentStep - 1,
  maxAccessibleStep,
  onStepSelect,
}: DoctorWorkflowStepperProps) {
  const maxStep = maxAccessibleStep ?? Math.max(currentStep, completedThrough);

  return (
    <ol
      className="doctor-workflow-stepper"
      aria-label={`Tiến trình khám, bước ${currentStep} trên ${WORKFLOW_STEPS.length}`}
    >
      {WORKFLOW_STEPS.map((label, index) => {
        const step = index + 1;
        const isComplete = step <= completedThrough;
        const isCurrent = step === currentStep;
        const clickable = Boolean(onStepSelect) && step <= maxStep && !isCurrent;
        const content = (
          <>
            <span className="doctor-workflow-step-number" aria-hidden="true">{isComplete ? <Check size={15} /> : step}</span>
            <span>{label}</span>
          </>
        );
        return (
          <li key={label} className={`doctor-workflow-step${isComplete ? " is-complete" : ""}${isCurrent ? " is-current" : ""}${clickable ? " is-clickable" : ""}`}
            aria-current={isCurrent ? "step" : undefined}>
            {clickable ? (
              <button type="button" className="doctor-workflow-step-button" onClick={() => onStepSelect?.(step)}>
                {content}
              </button>
            ) : content}
          </li>
        );
      })}
    </ol>
  );
}
