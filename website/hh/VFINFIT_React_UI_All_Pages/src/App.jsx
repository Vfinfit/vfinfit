import React from "react";
import { Routes, Route } from "react-router-dom";
import OverviewPage from "./pages/OverviewPage";
import DepositProtectionPage from "./pages/DepositProtectionPage";
import LicensingPage from "./pages/LicensingPage";
import FeesPage from "./pages/FeesPage";
import SecurityPage from "./pages/SecurityPage";
import RiskDisclosuresPage from "./pages/RiskDisclosuresPage";
import ProductsPage from "./pages/ProductsPage";
import TrustCenterPage from "./pages/TrustCenterPage";
import AboutPage from "./pages/AboutPage";
import ContactPage from "./pages/ContactPage";
import AuthPage from "./pages/AuthPage";
import OTPPage from "./pages/OTPPage";
import FAQPage from "./pages/FAQPage";
import DownloadPage from "./pages/DownloadPage";
import BlogPage from "./pages/BlogPage";
import NotFoundPage from "./pages/NotFoundPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<OverviewPage />} />
      <Route path="/deposit-protection" element={<DepositProtectionPage />} />
      <Route path="/licensing" element={<LicensingPage />} />
      <Route path="/fees" element={<FeesPage />} />
      <Route path="/security" element={<SecurityPage />} />
      <Route path="/risk-disclosures" element={<RiskDisclosuresPage />} />
      <Route path="/products" element={<ProductsPage />} />
      <Route path="/trust-center" element={<TrustCenterPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/otp" element={<OTPPage />} />
      <Route path="/faq" element={<FAQPage />} />
      <Route path="/download" element={<DownloadPage />} />
      <Route path="/blog" element={<BlogPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}