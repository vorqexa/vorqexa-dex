import { PositionsModule } from "@orderly.network/portfolio";
import { useTradingLocalStorage } from "@orderly.network/trading";
import { Box } from "@orderly.network/ui";
import { useOrderlyConfig } from "@/utils/config";
import { getPageMeta } from "@/utils/seo";
import { renderSEOTags } from "@/utils/seo-tags";
import { generatePageTitle } from "@/utils/utils";

export default function PortfolioPositions() {
  const config = useOrderlyConfig();
  const local = useTradingLocalStorage();

  const pageMeta = getPageMeta();
  const pageTitle = generatePageTitle("Positions");

  return (
    <>
      {renderSEOTags(pageMeta, pageTitle)}
      <Box
        p={6}
        pb={0}
        intensity={900}
        r="xl"
        width="100%"
        style={{
          minHeight: 379,
          maxHeight: 2560,
          overflow: "hidden",
          height: "calc(100vh - 48px - 29px - 48px)",
        }}
      >
        <PositionsModule.PositionsPage
          sharePnLConfig={config.tradingPage.sharePnLConfig}
          pnlNotionalDecimalPrecision={local.pnlNotionalDecimalPrecision}
          calcMode={local.unPnlPriceBasis}
        />
      </Box>
    </>
  );
}
