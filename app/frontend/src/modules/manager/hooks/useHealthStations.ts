import {listHealthStations} from "../services/doctorAccountService";
import {useManagerQuery} from "./useManagerQuery";

export function useHealthStations() {
  const result = useManagerQuery(listHealthStations);
  return {stations:result.data??[],loaded:!result.loading,error:result.error,reload:result.refresh};
}
