import { OrdersModule } from "@orderly.network/portfolio";
import { Box } from "@orderly.network/ui";
import { useOrderlyConfig } from "@/utils/config";
import { getPageMeta } from "@/utils/seo";
import { renderSEOTags } from "@/utils/seo-tags";
import { generatePageTitle } from "@/utils/utils";

export default function PortfolioOrders() {
  const config = useOrderlyConfig();
  const pageMeta = getPageMeta();
  const pageTitle = generatePageTitle("Orders");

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
        <OrdersModule.OrdersPage
          sharePnLConfig={config.tradingPage.sharePnLConfig}
        />
      </Box>
    </>
  );
}
