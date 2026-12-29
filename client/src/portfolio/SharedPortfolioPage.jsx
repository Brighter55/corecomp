import { useParams } from "react-router-dom";

import PortfolioPage from "./PortfolioPage.jsx";

export default function SharedPortfolioPage() {
  const { token } = useParams();
  return <PortfolioPage sharedToken={token} />;
}
