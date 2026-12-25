import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";
import ContactForm from "@/components/ContactForm";
import StartProjectLink from "@/components/StartProjectLink";
import TestimonialCarousel from "@/components/TestimonialCarousel";
import NotionMedia from "@/components/NotionMedia";
import ScrollToTop from "@/components/ScrollToTop";
import PinterestGrid, { type PinItem } from "@/components/PinterestGrid";
import MomentVideo from "@/components/MomentVideo";
import { GRID_WIDTHS, HERO_WIDTHS, mediaSrc, mediaSrcSet } from "@/lib/notion-media";
import { getLogos, getPhotographyItems, getMoments, getTestimonials, SHOW_PLACEHOLDERS } from "@/lib/notion";

export const metadata = { alternates: { canonical: "/" } };

export const revalidate = 60;

const PLACEHOLDER_MOMENTS = [
  { id: "shot-01", size: "700/900", caption: <><b>Adidas</b> — Season launch, on-location detail shot.</> },
  { id: "shot-02", size: "900/600", caption: <><b>Flow State</b> — Grit &amp; Gloss campaign, wide establishing shot.</> },
  { id: "shot-03", size: "700/700", caption: <><b>Puma</b> — Training capsule, product-in-motion still.</> },
  { id: "shot-04", size: "700/1000", caption: <><b>Salomon</b> — Trail campaign, portrait close-up.</> },
  { id: "shot-05", size: "900/550", caption: <><b>Gig</b> — Content campaign, behind-the-scenes b-roll frame.</> },
  { id: "shot-06", size: "700/850", caption: <><b>Craghoppers</b> — Outdoor gear shoot, environmental portrait.</> },
];

const PLACEHOLDER_REEL: PinItem[] = [
  { key: "seif-fashion-01", src: "https://picsum.photos/seed/seif-fashion-01/700/900", alt: "Editorial fashion photography" },
  { key: "seif-fnb-01", src: "https://picsum.photos/seed/seif-fnb-01/900/600", alt: "F&B photography" },
  { key: "seif-event-01", src: "https://picsum.photos/seed/seif-event-01/700/700", alt: "Event photography" },
  { key: "seif-fashion-03", src: "https://picsum.photos/seed/seif-fashion-03/700/1000", alt: "Fashion campaign" },
  { key: "seif-fnb-02", src: "https://picsum.photos/seed/seif-fnb-02/900/550", alt: "F&B detail" },
  { key: "seif-event-02", src: "https://picsum.photos/seed/seif-event-02/700/850", alt: "Event portrait" },
  { key: "seif-fashion-04", src: "https://picsum.photos/seed/seif-fashion-04/700/900", alt: "Fashion lifestyle" },
  { key: "seif-fnb-03", src: "https://picsum.photos/seed/seif-fnb-03/900/650", alt: "F&B ambience" },
];

// A dense grid packs cleanly regardless of count, but pulling too few
// photos still leaves the section looking sparse — and always showing the
// same fixed few gets stale as more get added. Shuffle and take a chunk.
function pickRandom<T>(items: T[], count: number): T[] {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, count);
}

export default async function HomePage() {
  const [logos, photos, moments, testimonials] = await Promise.all([
    getLogos(),
    getPhotographyItems(),
    getMoments(),
    getTestimonials(),
  ]);
  const reelItems: PinItem[] =
    photos.length === 0 && SHOW_PLACEHOLDERS
      ? PLACEHOLDER_REEL
      : pickRandom(photos, Math.min(photos.length, 14)).map((item) => ({
          key: item.id,
          src: mediaSrc(item.image, { width: 960 })!,
          srcSet: mediaSrcSet(item.image, GRID_WIDTHS),
          fullSrcSet: mediaSrcSet(item.image, HERO_WIDTHS),
          alt: item.caption || "Photograph",
          isVideo: item.image?.isVideo,
        }));

  return (
    <>
      <ScrollToTop />
      <Header active="home" transparent />

      <main>
        <section className="hero">
          <video
            className="hero-video"
            autoPlay
            muted
            loop
            playsInline
            poster="https://vz-34d2648d-c2d.b-cdn.net/3de0461f-9632-4e3e-bc8e-1d1fa7fc4f98/thumbnail_ab141372.jpg"
          >
            <source
              media="(min-width: 1000px)"
              src="https://vz-34d2648d-c2d.b-cdn.net/3de0461f-9632-4e3e-bc8e-1d1fa7fc4f98/play_720p.mp4"
              type="video/mp4"
            />
            <source
              src="https://vz-34d2648d-c2d.b-cdn.net/3de0461f-9632-4e3e-bc8e-1d1fa7fc4f98/play_480p.mp4"
              type="video/mp4"
            />
          </video>
          <div className="hero-inner">
            <h1>Seif Moaz</h1>
            <p className="role-line">
              Creative Director <span className="sep">,</span> Visual Storyteller &amp; Editor
            </p>
            <div className="tagline-block">
              <p className="shoot-cats">Commercial — Brand Content — F&amp;B — Event Coverage</p>
              <p className="location">Egypt + Worldwide</p>
            </div>
            <div className="hero-actions">
              <StartProjectLink className="btn-primary">Start a project</StartProjectLink>
              <Link className="btn-secondary" href="/work">View work</Link>
            </div>
          </div>
        </section>

        <section className="brands wrap">
          <div className="brand-grid">
            {logos.length === 0 && SHOW_PLACEHOLDERS ? (
              <>
                <Link className="brand-name" href="/work">N&apos;GO</Link>
                <Link className="brand-name" href="/work">Waterman Paris</Link>
                <Link className="brand-name" href="/work">Adidas</Link>
                <Link className="brand-name" href="/work">Craghoppers</Link>
                <Link className="brand-name" href="/work">Flow State</Link>
                <Link className="brand-name" href="/work">Salomon</Link>
                <Link className="brand-name" href="/work">Gig</Link>
                <Link className="brand-name" href="/work">Stevens Bikes</Link>
              </>
            ) : (
              logos.map((logo) => (
                <Reveal key={logo.id}>
                  <Link className="brand-name" href={logo.href || "/work"}>
                    {logo.logo ? (
                      <NotionMedia media={logo.logo} alt={logo.name} className="brand-logo-img" trim />
                    ) : (
                      logo.name
                    )}
                  </Link>
                </Reveal>
              ))
            )}
          </div>
          <Reveal className="view-all-wrap">
            <Link className="view-all" href="/work">View all projects →</Link>
          </Reveal>
        </section>

        {(moments.length > 0 || SHOW_PLACEHOLDERS) && <section className="wrap shots">
          <Reveal className="section-head">
            <h2>The &ldquo;Side Quests&rdquo;</h2>
          </Reveal>
          <div className="shots-masonry">
            {moments.length === 0
              ? PLACEHOLDER_MOMENTS.map((shot) => (
                  <div className="shot-item" key={shot.id}>
                    <div className="shot-media">
                      <MomentVideo
                        src="https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4"
                        poster={`https://picsum.photos/seed/${shot.id}/${shot.size}`}
                      />
                    </div>
                    <p className="shot-caption">{shot.caption}</p>
                  </div>
                ))
              : moments.map((moment) => {
                  const content = (
                    <>
                      <div className="shot-media">
                        <MomentVideo src={moment.videoUrl} poster={moment.poster ?? undefined} />
                      </div>
                      {moment.caption && <p className="shot-caption">{moment.caption}</p>}
                    </>
                  );
                  return (
                    <Reveal className="shot-item" key={moment.id}>
                      {moment.projectSlug ? (
                        <Link className="shot-link" href={`/work/${moment.projectSlug}`}>
                          {content}
                        </Link>
                      ) : (
                        content
                      )}
                    </Reveal>
                  );
                })}
          </div>
        </section>}

        <section className="wrap reel" id="work">
          <Reveal className="section-head">
            <h2>Photography</h2>
          </Reveal>
          <PinterestGrid items={reelItems} reveal />
          <Reveal className="view-all-wrap">
            <Link className="view-all" href="/photography">View full archive →</Link>
          </Reveal>
        </section>

        <div className="white-band">
          <section className="about" id="contact">
            <div className="wrap about-grid">
              <Reveal className="about-photo">
                <img src="/uploads/contact-photo-960.webp" alt="Seif Moaz" loading="lazy" decoding="async" />
              </Reveal>
              <Reveal>
                <p className="hero-eyebrow" style={{ marginBottom: 16 }}>About</p>
                <h2>A hobby that got <span className="serif">a little out of hand.</span></h2>
                <p>
                  Cairo based, shooting across fashion, F&amp;B, and live events for the past several years,
                  after what started as a hobby turned into full time work. Every project starts the same
                  way: understanding what actually needs to come out of the shoot, then finding the angle
                  nobody else in the room would catch, whether that&apos;s a campaign, a menu, or a night
                  that only happens once. Outside client work the camera doesn&apos;t really stop either:
                  filming my own skydiving jumps, or putting together a summer montage every year that
                  somehow keeps finding its way onto people&apos;s TikTok FYP.
                </p>
              </Reveal>
            </div>

            <div className="wrap">
              <Reveal className="about-stats">
                <div>
                  <span className="stat-num">60+</span>
                  <span className="stat-label">Brands worked with</span>
                </div>
                <div>
                  <span className="stat-num">2M+ EGP</span>
                  <span className="stat-label">Generated in combined brand revenue</span>
                </div>
                <div>
                  <span className="stat-num">5M+</span>
                  <span className="stat-label">Views generated across social media</span>
                </div>
              </Reveal>
            </div>

            <div className="wrap" id="start">
              <Reveal className="form-head">
                <h2>Start a <span className="serif">project.</span></h2>
                <p>
                  Tell me a little about it, or email{" "}
                  <a href="mailto:contact@seifmoaz.com">contact@seifmoaz.com</a>.
                </p>
              </Reveal>
              <Reveal>
                <ContactForm />
              </Reveal>
            </div>
          </section>
        </div>

        {(testimonials.length > 0 || SHOW_PLACEHOLDERS) && (
          <section className="testimonials" id="testimonials">
            <Reveal>
              <TestimonialCarousel testimonials={testimonials} />
            </Reveal>
          </section>
        )}
      </main>

      <Footer />
    </>
  );
}
