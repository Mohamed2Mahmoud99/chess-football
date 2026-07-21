import { useEffect, useRef } from "react";

const BASE = import.meta.env.BASE_URL;

function getIframeSrc(): string {
  const base = `${BASE}game.html`.replace(/\/+/g, "/");
  const params = new URLSearchParams(window.location.search);
  const checkout = params.get("checkout");
  const userId = params.get("user_id");
  const priceId = params.get("price_id");
  if (checkout) {
    const qs = new URLSearchParams({ checkout, ...(userId && { user_id: userId }), ...(priceId && { price_id: priceId }) });
    return `${base}?${qs}`;
  }
  return base;
}

export default function App() {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const handleResize = () => {
      if (iframeRef.current) {
        iframeRef.current.style.height = `${window.innerHeight}px`;
      }
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Clean checkout params from top-level URL after passing to iframe
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has("checkout")) {
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  const gameSrc = getIframeSrc();

  return (
    <iframe
      ref={iframeRef}
      src={gameSrc}
      style={{
        width: "100%",
        height: "100vh",
        border: "none",
        display: "block",
        background: "#0a0a0a",
      }}
      title="Chess Football"
      allow="autoplay"
    />
  );
}
