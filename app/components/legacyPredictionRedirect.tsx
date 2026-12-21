import { Navigate, useLocation } from "react-router-dom";
import { migratePredictionPath } from "@/utils/navigationPaths";

export function LegacyPredictionRedirect() {
  const { pathname, search, hash } = useLocation();
  return (
    <Navigate
      to={`${migratePredictionPath(pathname)}${search}${hash}`}
      replace
    />
  );
}
