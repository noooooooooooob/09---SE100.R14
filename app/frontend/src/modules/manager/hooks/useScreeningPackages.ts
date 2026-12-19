import {useCallback,useState} from "react";
import {listScreeningPackages} from "../services/screeningPackageService";
import {useDebounced} from "./useDebounced";
import {useManagerQuery} from "./useManagerQuery";

export function useScreeningPackages() {
  const [keyword,setKeyword] = useState("");
  const debounced = useDebounced(keyword,350);
  const result = useManagerQuery(useCallback(()=>listScreeningPackages(debounced),[debounced]),keyword===debounced);
  return {...result,keyword,setKeyword,data:result.data??[],loading:result.loading||keyword!==debounced,reload:result.refresh};
}
