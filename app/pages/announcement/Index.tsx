import { useParams } from "react-router-dom";
import { useTranslation } from "@orderly.network/i18n";
import { AnnouncementCenterPage } from "@orderly.network/ui-notification";
import { getPageMeta } from "@/utils/seo";
import { renderSEOTags } from "@/utils/seo-tags";
import { generatePageTitle } from "@/utils/utils";

export default function AnnouncementIndex() {
  const { slug } = useParams();
  const { t } = useTranslation();
  return (
    <>
      {renderSEOTags(
        getPageMeta(),
        generatePageTitle(t("notification.centerTitle")),
      )}
      <AnnouncementCenterPage slug={slug} />
    </>
  );
}
