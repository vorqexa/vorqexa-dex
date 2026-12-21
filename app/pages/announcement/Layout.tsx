import { Outlet } from "react-router-dom";
import { Scaffold } from "@orderly.network/ui-scaffold";
import { useAnnouncementLayout } from "@/hooks/useAnnouncementLayout";
import { useNav } from "@/hooks/useNav";
import { useOrderlyConfig } from "@/utils/config";

export default function AnnouncementLayout() {
  const layoutProps = useAnnouncementLayout();
  const config = useOrderlyConfig();
  const { onRouteChange } = useNav();

  return (
    <Scaffold
      {...layoutProps}
      mainNavProps={{
        ...config.scaffold.mainNavProps,
        initialMenu: "/announcement",
      }}
      footerProps={config.scaffold.footerProps}
      routerAdapter={{
        onRouteChange,
        currentPath: "/announcement",
      }}
      bottomNavProps={config.scaffold.bottomNavProps}
    >
      <Outlet />
    </Scaffold>
  );
}
