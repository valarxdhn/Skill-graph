"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Load a read-only catalogue with retryable loading and error states.
 * @param {() => Promise<unknown>} loader
 */
export default function useCatalog(loader) {
  const [data, setData] = useState([]);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [requestVersion, setRequestVersion] = useState(0);

  useEffect(() => {
    let active = true;
    loader()
      .then((result) => {
        if (!active) return;
        setData(result);
        setError("");
        setStatus("success");
      })
      .catch((requestError) => {
        if (!active) return;
        setError(requestError.message || "The catalogue could not be loaded.");
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [loader, requestVersion]);

  const retry = useCallback(() => {
    setError("");
    setStatus("loading");
    setRequestVersion((version) => version + 1);
  }, []);

  return { data, status, error, retry };
}
