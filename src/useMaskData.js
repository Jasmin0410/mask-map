import { useEffect, useState } from "react";
import { GetMaskData } from "./Component/common/GetData";

const RETRY_DELAY = 60000;

// Loads the stores once, because the source stopped updating in March 2022.
// Only a failed request is retried.
export function useMaskData() {
  const [stores, setStores] = useState([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let disposed = false;
    let timer;

    const load = async () => {
      const data = await GetMaskData();
      if (disposed) return;
      setFailed(!data);
      if (data) setStores(data);
      else timer = setTimeout(load, RETRY_DELAY);
    };

    load();
    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, []);

  return { stores, failed };
}
