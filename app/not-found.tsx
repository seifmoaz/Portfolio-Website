import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import ScrollToTop from "@/components/ScrollToTop";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <ScrollToTop />
      <Header />
      <main className="coming-soon">
        <div>
          <h1>
            Out of
            <span className="accent-word">frame.</span>
          </h1>
          <p className="sub">This page doesn&apos;t exist, or it has moved.</p>
          <div className="project-actions">
            <Link className="btn-primary" href="/work">View work</Link>
            <Link className="view-all" href="/">Back to home</Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
