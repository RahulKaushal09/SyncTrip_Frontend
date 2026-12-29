import { IMAGE_BASE_URL } from "@/constants/images";
import 'bootstrap/dist/css/bootstrap.min.css';
// import { Toaster } from 'react-hot-toast';
// import { LoginProvider } from '@/components/providers/LoginProvider';
// import Footer from '@/components/Footer/Footer';

import './globals.css'; // relative path to the file

// import NavbarWrapper from './../components/Navbar/NavbarWrapper';
// import NavbarClient from '@/components/Navbar/NavbarClient';
// import ExploreNearby from '@/components/Explore/ExploreNearby';
// import { LoaderProvider } from '@/components/providers/LoaderContext';
// import { RouteChangeHandler } from './Handlers/RouteChangeHandler';
// import NavbarServer from '@/components/Navbar/NavbarServer';
export const metadata = {
  metadataBase: new URL('https://synctrip.in'),
  title: {
    default: 'SyncTrip – Find Travel Buddies & Plan Trips in India',
    template: '%s | SyncTrip',
    // Now: blog pages get "Solo Travel India Guide | SyncTrip"
    // Homepage overrides this with its own full title in page.tsx
  },
  description: 'SyncTrip connects solo travelers across India. Find a travel buddy, join trip groups, and plan rides, sports, movies & local hangouts. Free on Android & iOS.',
  robots: 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1',
};

import Script from 'next/script';
import dynamic from 'next/dynamic';
// import { LoaderProvider } from '@/components/providers/LoaderContext';
import LayoutUIController from '@/components/Layout/LayoutUIController';
import ClientProviders from '@/components/providers/ClientProviders';
import DownloadPopup from '@/components/popups/DownloadAppPopup';
import AttributionCapture from '@/components/Layout/AttributionCapture';


const Footer = dynamic(() => import('@/components/Footer/Footer'));

// import generateSitemap from '@/temp/generateStaticSitemap';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // let user: User | null = null;

  // const cookieStore = cookies(); // Safe on server
  // const cookie = (await cookieStore).get('userInfo')?.value;

  // if (cookie) {
  //   try {
  //     user = JSON.parse(cookie);
  //   } catch {
  //     user = null;
  //   }
  // }
  // generateSitemap().catch((error) => {
  //   console.error('Failed to generate sitemap:', error);
  //   process.exit(1);
  // });
  return (
    <html lang="en">
      <body>
        {/* The old homepage preloaded its hero image (Images/HomePageBg.png) here, on every
            page. Restore it only if reverting to src/app/_old. */}
        <Script
          id="clarity-script"
          strategy="lazyOnload"

          dangerouslySetInnerHTML={{
            __html: `(function(c,l,a,r,i,t,y){
        c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
        t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    })(window, document, "clarity", "script", "ss9aac6yj2");`,
          }}
        />

        <Script
          src="https://www.googletagmanager.com/gtag/js?id=AW-17836239160"
          strategy="lazyOnload"
        />

        <Script id="gtag-init" strategy="lazyOnload">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'AW-17836239160', { allow_enhanced_conversions: true });
          `}
        </Script>

        {/* Meta Pixel - website ad conversions (club ticket checkout). The
            same Purchase also goes server-side via the Conversions API with
            a shared event id, so Meta counts it once. */}
        {process.env.NEXT_PUBLIC_META_PIXEL_ID && (
          <Script id="meta-pixel" strategy="afterInteractive">
            {`
              !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
              n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
              document,'script','https://connect.facebook.net/en_US/fbevents.js');
              fbq('init', '${process.env.NEXT_PUBLIC_META_PIXEL_ID}');
              fbq('track', 'PageView');
            `}
          </Script>
        )}


        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="preconnect" href={IMAGE_BASE_URL} />
        <div className="App">
          {/* <LoaderProvider>
            <LoginProvider> */}
          {/* You can add a global navbar or context providers here */}
          {/* <NavbarWrapper /> */}
          {/* <RouteChangeHandler /> */}
          {/* <NavbarClient /> */}
          {/* <ExploreNearby /> */}
          {/* {<div className="announcement-bar" style={{ height: "25px", display: "none" }}>
                <div className="announcement-track">
                  <div className="announcement-content">
                    <span>SYNCTRIP APP IS LAUNCHING THIS MARCH!</span>
                  </div>
                </div>
              </div>} */}
          {/* <div style={{ height: "25px" }}></div> */}
          {/* {children} */}
          <AttributionCapture />
          <ClientProviders>
            {/* <DownloadPopup /> */}
            <LayoutUIController>
              {children}
            </LayoutUIController>
          </ClientProviders>
          {/* <Toaster position='top-right' /> */}
          {/* </LoginProvider>
          </LoaderProvider> */}
        </div>
        <Footer />
      </body>
    </html>
  );
}
