import {useEffect, useState} from "react";

export function useManagerQuery<T>(load: () => Promise<T>, enabled=true) {
  const [version,setVersion] = useState(0);
  const [state,set] = useState<{load: typeof load; version:number; data?:T; error?:string}>();
  useEffect(()=>{
    if (!enabled) return;
    let current = true;
    load().then(data=>{ if(current) set({load,version,data}); })
      .catch(e=>{ if(current) set({load,version,error:e instanceof Error ? e.message : "Không tải được dữ liệu"}); });
    return ()=>{ current=false; };
  },[load,enabled,version]);
  const ready = enabled && state?.load===load && version===state.version;
  return {data:ready ? state.data:undefined,error:ready ? state.error:undefined,loading:enabled && !ready,
    refresh:()=>setVersion(v=>v+1)};
}

export function useAction() {
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  async function run(action:()=>Promise<unknown>, message:string) {
    if (busy) return;
    setBusy(true);
    setError(""); setNotice("");
    try { await action(); setNotice(message); }
    catch(e) { setError(e instanceof Error ? e.message : "Thao tác thất bại"); }
    finally {setBusy(false);}
  }
  return {busy,error,notice,run,reset:()=>{setError("");setNotice("");}};
}
