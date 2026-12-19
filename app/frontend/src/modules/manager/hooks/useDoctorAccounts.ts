import {useCallback,useState} from "react";
import {listDoctorAccounts} from "../services/doctorAccountService";
import {useDebounced} from "./useDebounced";
import {useManagerQuery} from "./useManagerQuery";

export function useDoctorAccounts() {
  const [keyword,change] = useState("");
  const [page,setPage] = useState(0);
  const debounced = useDebounced(keyword,350);
  const result = useManagerQuery(useCallback(() =>
    listDoctorAccounts({keyword:debounced,page,size:10}),[debounced,page]),debounced===keyword);
  return {...result, keyword, page, setPage,
    loading: result.loading || keyword!==debounced,
    setKeyword:(next:string)=>{change(next);setPage(0);},
    reload:result.refresh, reloadFirstPage:()=>{setPage(0);result.refresh();}};
}
