import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { getPerpSymbol } from "@/utils/perpSymbolStorage";

export default function PerpIndex() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const searchParamsString = searchParams.toString();
    const redirectPath = `/perp/${getPerpSymbol()}${searchParamsString ? `?${searchParamsString}` : ""}`;
    navigate(redirectPath, { replace: true });
  }, [navigate, searchParams]);

  return null;
}
