import Footer from "@/components/Footer";
import Header from "@/components/Header";
import ScrollToTop from "@/components/ScrollToTop";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Shop",
  description: "Something for your own edits is coming, from Seif Moaz.",
  path: "/shop",
});

export default function ShopPage() {
  return (
    <>
      <ScrollToTop />
      <Header active="shop" />
      <main className="coming-soon">
        <div>
          <h1>
            Currently
            <span className="accent-word">developing.</span>
          </h1>
          <p className="sub">Something for your own edits is coming ;)</p>
        </div>
      </main>
      <Footer />
    </>
  );
}
