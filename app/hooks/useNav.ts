import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { RouteOption } from "@orderly.network/types";
import { migratePredictionPath } from "@/utils/navigationPaths";
import { getPerpSymbol } from "@/utils/perpSymbolStorage";

export function useNav() {
  const navigate = useNavigate();
  const location = useLocation();

  const onRouteChange = useCallback(
    (option: RouteOption) => {
      if (option.target === "_blank") {
        window.open(option.href, "_blank", "noopener,noreferrer");
        return;
      }

      const announcementNavigation = option.scope === "announcement";
      const hashStart = option.href.indexOf("#");
      const pathWithSearch =
        hashStart < 0 ? option.href : option.href.slice(0, hashStart);
      const hash =
        hashStart < 0
          ? announcementNavigation
            ? ""
            : location.hash
          : option.href.slice(hashStart);
      const queryStart = pathWithSearch.indexOf("?");
      const pathname =
        queryStart < 0 ? pathWithSearch : pathWithSearch.slice(0, queryStart);
      const search =
        queryStart < 0
          ? announcementNavigation
            ? ""
            : location.search
          : pathWithSearch.slice(queryStart);
      const routeMap: Record<string, string> = {
        "/portfolio/feeTier": "/portfolio/fee",
        "/portfolio/apiKey": "/portfolio/api-key",
      };
      const path =
        pathname === "/"
          ? `/perp/${getPerpSymbol()}`
          : migratePredictionPath(routeMap[pathname] || pathname);

      navigate(`${path}${search}${hash}`, { replace: option.replace });
    },
    [navigate, location.search, location.hash],
  );

  return { onRouteChange };
}
