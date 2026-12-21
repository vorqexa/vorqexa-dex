import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { TradingPage } from "@orderly.network/trading";
import { useOrderlyConfig } from "@/utils/config";
import { setPerpSymbol } from "@/utils/perpSymbolStorage";
import { getPageMeta } from "@/utils/seo";
import { renderSEOTags } from "@/utils/seo-tags";
import { formatSymbol, generatePageTitle } from "@/utils/utils";

export default function PerpSymbol() {
  const { symbol } = useParams();
  const config = useOrderlyConfig();

  useEffect(() => {
    if (symbol) setPerpSymbol(symbol);
  }, [symbol]);

  if (!symbol) return null;

  const pageMeta = getPageMeta();
  const pageTitle = generatePageTitle(formatSymbol(symbol));

  return (
    <div className="h-full">
      {renderSEOTags(pageMeta, pageTitle)}
      <TradingPage
        symbol={symbol}
        tradingViewConfig={config.tradingPage.tradingViewConfig}
        sharePnLConfig={config.tradingPage.sharePnLConfig}
      />
      <div className="md:hidden pb-2 pt-8 text-center">
        <span className="oui-text-2xs oui-text-base-contrast-54">
          Charts powered by{" "}
          <a
            href="https://tradingview.com"
            target="_blank"
            rel="noopener noreferrer"
          >
            TradingView
          </a>
        </span>
      </div>
    </div>
  );
}
