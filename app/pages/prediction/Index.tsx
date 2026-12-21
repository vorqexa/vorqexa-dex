import { Navigate, useParams, useSearchParams } from "react-router-dom";
import { PredictionPage } from "@orderly.network/prediction";
import { useFeatureEnabled } from "@orderly.network/react-app";
import { getPerpSymbol } from "@/utils/perpSymbolStorage";
import { getPageMeta } from "@/utils/seo";
import { renderSEOTags } from "@/utils/seo-tags";
import { generatePageTitle } from "@/utils/utils";

export default function PredictionIndex() {
  const { symbol } = useParams();
  const [searchParams] = useSearchParams();
  const enabled = useFeatureEnabled("prediction");

  if (!enabled) {
    const searchParamsString = searchParams.toString();
    const queryString = searchParamsString ? `?${searchParamsString}` : "";
    return <Navigate replace to={`/perp/${getPerpSymbol()}${queryString}`} />;
  }

  const pageMeta = getPageMeta();
  const pageTitle = generatePageTitle("Predict");

  return (
    <>
      {renderSEOTags(pageMeta, pageTitle)}
      <PredictionPage symbol={symbol} />
    </>
  );
}
