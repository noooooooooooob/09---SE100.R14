import {listExamQuotas} from "../services/examQuotaService";
import {useManagerQuery} from "./useManagerQuery";

export function useExamQuotas() {
  const result = useManagerQuery(listExamQuotas);
  return {...result,data:result.data??[],reload:result.refresh};
}
