import {useCallback,useState} from "react";
import {listDoctorAccounts} from "../services/doctorAccountService";
import {useDebounced} from "./useDebounced";
import {useManagerQuery} from "./useManagerQuery";

export function useDoctorAccounts() {
  const [keyword,change] = useState("");
  const [status,filter] = useState<import("../../../types/doctorAccount").AccountStatus | "">("");
  const [page,setPage] = useState(0);
  const debounced = useDebounced(keyword,350);
  const result = useManagerQuery(useCallback(() =>
    listDoctorAccounts({keyword:debounced,status,page,size:10}),[debounced,page,status]),debounced===keyword);
  return {...result, keyword, page, setPage,
    loading: result.loading || keyword!==debounced,
    status, setStatus:(value:typeof status)=>{filter(value);setPage(0);},
    setKeyword:(next:string)=>{change(next);setPage(0);},
    reload:result.refresh, reloadFirstPage:()=>{setPage(0);result.refresh();}};
}
