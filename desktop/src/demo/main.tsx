import { createRoot } from "react-dom/client";
import { SampleHome } from "./SampleHome";

// Injected only in the standalone sample bundle. No desktop boot or saved profile.
declare const __SAMPLE_PRODUCT__: string;
document.title = __SAMPLE_PRODUCT__ + " · Offline sample";
createRoot(document.getElementById("root")!).render(
  <SampleHome productName={__SAMPLE_PRODUCT__} />,
);
