import { useState } from 'react';
import {
  Store,
  ShieldCheck,
  Smartphone,
  Printer,
  BookOpen,
  ArrowRight,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import firebaseAppletConfig from '../../firebase-applet-config.json';

const HERO_IMG = '/src/assets/images/grocery_store_counter_1798647271243.jpg';
const PANTRY_IMG = '/src/assets/images/bengali_spices_pantry_1798647272628.jpg';

export function LoginView() {
  const { handleSignIn, signingIn, signInError, signInErrorCode, notify } = useStore();
  const [heroFailed, setHeroFailed] = useState(false);
  const [pantryFailed, setPantryFailed] = useState(false);
  const [copiedDomain, setCopiedDomain] = useState(false);

  const currentDomain =
    typeof window !== 'undefined' ? window.location.hostname : '';
  const projectId =
    import.meta.env.VITE_FIREBASE_PROJECT_ID || firebaseAppletConfig.projectId;
  const firebaseAuthSettingsUrl = `https://console.firebase.google.com/project/${projectId}/authentication/settings`;

  const handleCopyDomain = async () => {
    if (!currentDomain) return;
    try {
      await navigator.clipboard.writeText(currentDomain);
      setCopiedDomain(true);
      notify('ডোমেইনটি কপি হয়েছে');
      window.setTimeout(() => setCopiedDomain(false), 2000);
    } catch {
      notify('কপি করা যায়নি, অনুগ্রহ করে লিখে নিন', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      {/* Top 3-zone bar */}
      <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-5 flex items-center justify-between gap-6 border-b border-line">
        <span className="text-xl font-semibold tracking-tight text-brand whitespace-nowrap shrink-0 flex items-center gap-2">
          <Store className="w-5 h-5" />
          মুদি খাতা
        </span>

        <nav className="hidden md:flex items-center gap-6 text-sm text-ink-muted">
          <a href="#features" className="hover:text-ink transition-colors whitespace-nowrap shrink-0">
            সুবিধাসমূহ
          </a>
          <a href="#workflow" className="hover:text-ink transition-colors whitespace-nowrap shrink-0">
            কাজের ধাপ
          </a>
        </nav>

        <button
          type="button"
          onClick={() => void handleSignIn()}
          disabled={signingIn}
          className="px-4 py-2 min-h-[40px] rounded-lg bg-brand text-white text-sm font-medium hover:bg-brand-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          {signingIn ? 'প্রবেশ হচ্ছে...' : 'সাইন ইন করুন'}
        </button>
      </header>

      {/* Main Hero Split */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-10 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs text-ink-muted mb-3">
              বাংলাদেশের মুদি দোকানের ডিজিটাল হিসাব · ক্লাউড সিঙ্ক
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl leading-[1.2] font-normal text-ink mb-5 [text-wrap:balance]">
              আপনার মুদি দোকানের বিক্রি, স্টক ও বাকি খাতা এক জায়গায়
            </h1>
            <p className="text-base sm:text-lg text-ink-muted leading-relaxed mb-8 max-w-xl">
              মোবাইল, ট্যাবলেট কিংবা ডেস্কটপ—যে কোনো ডিভাইস থেকে দ্রুত বিল তৈরি করুন,
              রসিদ প্রিন্ট করুন, পণ্যের মজুদ ট্র্যাক করুন এবং কাস্টমারের বাকি আদায় করুন।
            </p>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
              <button
                type="button"
                onClick={() => void handleSignIn()}
                disabled={signingIn}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 min-h-[48px] rounded-lg bg-brand text-white text-base font-medium hover:bg-brand-hover active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <span>{signingIn ? 'লগইন হচ্ছে...' : 'গুগল অ্যাকাউন্ট দিয়ে শুরু করুন'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {signInError ? (
              signInErrorCode === 'unauthorized-domain' ? (
                <div className="mt-3 p-4 rounded-xl border border-danger/30 bg-danger-soft text-sm space-y-3">
                  <p className="text-danger font-medium leading-snug">{signInError}</p>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    সমাধান করতে নিচের ডোমেইনটি কপি করে Firebase Console → Authentication →
                    Settings → Authorized domains-এ যুক্ত করুন:
                  </p>
                  <div className="flex items-center gap-2 bg-surface border border-line rounded-lg p-2">
                    <code className="flex-1 text-xs font-mono text-ink break-all px-1">
                      {currentDomain}
                    </code>
                    <button
                      type="button"
                      onClick={() => void handleCopyDomain()}
                      className="min-h-[34px] px-2.5 rounded-md border border-line bg-canvas text-xs text-ink hover:bg-surface-muted inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      {copiedDomain ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-accent" />
                          <span>কপি হয়েছে</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>কপি</span>
                        </>
                      )}
                    </button>
                  </div>
                  <a
                    href={firebaseAuthSettingsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-brand underline underline-offset-4 hover:text-brand-hover"
                  >
                    <span>Firebase Authorized domains খুলুন</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              ) : (
                <p className="text-sm text-danger mt-2 leading-relaxed">{signInError}</p>
              )
            ) : (
              <p className="text-xs text-ink-soft mt-1">
                আপনার প্রতিটি দোকানের তথ্য আপনার নিজস্ব অ্যাকাউন্টে সম্পূর্ণ সুরক্ষিত থাকবে।
              </p>
            )}

            <div className="mt-8 pt-6 border-t border-line grid grid-cols-3 gap-4 text-sm">
              <div>
                <p className="font-semibold text-ink font-ui">দ্রুত বিলিং</p>
                <p className="text-xs text-ink-muted mt-0.5">নগদ, বিকাশ ও বাকি</p>
              </div>
              <div>
                <p className="font-semibold text-ink font-ui">থার্মাল রসিদ</p>
                <p className="text-xs text-ink-muted mt-0.5">৫৮/৮০ মি.মি. প্রিন্ট</p>
              </div>
              <div>
                <p className="font-semibold text-ink font-ui">বাকি খাতা</p>
                <p className="text-xs text-ink-muted mt-0.5">আদায় ও রিমাইন্ডার</p>
              </div>
            </div>
          </div>

          {/* Right Editorial Photography */}
          <div className="lg:col-span-6 relative flex flex-col">
            <div className="relative flex-1 min-h-[300px] lg:min-h-[420px] rounded-xl overflow-hidden border border-line bg-surface-muted">
              {!heroFailed ? (
                <img
                  src={HERO_IMG}
                  alt="আধুনিক মুদি দোকানের কাউন্টার ও সাজানো পণ্য"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-brand-soft to-surface-muted">
                  <Store className="w-12 h-12 text-brand mb-3" />
                  <p className="text-lg text-ink">মুদি খাতা ডিজিটাল কাউন্টার</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Capabilities Section */}
        <section id="features" className="mt-16 pt-12 border-t border-line">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <Smartphone className="w-5 h-5 text-brand mb-3" />
              <h2 className="text-lg font-medium text-ink mb-1.5">সব ডিভাইসে চলবে</h2>
              <p className="text-sm text-ink-muted leading-relaxed">
                ফোন, ট্যাবলেট এবং কম্পিউটারের পর্দার সাথে মানানসই সহজ ও পরিচ্ছন্ন ইন্টারফেস।
              </p>
            </div>
            <div>
              <BookOpen className="w-5 h-5 text-brand mb-3" />
              <h2 className="text-lg font-medium text-ink mb-1.5">সম্পূর্ণ বাকি খাতা</h2>
              <p className="text-sm text-ink-muted leading-relaxed">
                ক্রেতার নাম ও ফোনসহ বাকির হিসাব, আংশিক আদায় এবং তাগাদা বার্তা কপি করার সুবিধা।
              </p>
            </div>
            <div>
              <Printer className="w-5 h-5 text-brand mb-3" />
              <h2 className="text-lg font-medium text-ink mb-1.5">রসিদ ও রিপোর্ট</h2>
              <p className="text-sm text-ink-muted leading-relaxed">
                প্রতিটি বিক্রির রসিদ প্রিন্ট, দৈনিক লাভ-ক্ষতির হিসাব এবং CSV ফাইল ডাউনলোড।
              </p>
            </div>
            <div>
              <ShieldCheck className="w-5 h-5 text-brand mb-3" />
              <h2 className="text-lg font-medium text-ink mb-1.5">নিরাপদ ক্লাউড ব্যাকআপ</h2>
              <p className="text-sm text-ink-muted leading-relaxed">
                ফোন হারালেও আপনার দোকানের কোনো হিসাব হারাবে না, সাথে JSON ব্যাকআপের সুবিধা।
              </p>
            </div>
          </div>
        </section>

        {/* Secondary editorial band */}
        <section
          id="workflow"
          className="mt-16 rounded-xl border border-line bg-surface overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch"
        >
          <div className="md:col-span-5 min-h-[220px] bg-surface-muted overflow-hidden">
            {!pantryFailed ? (
              <img
                src={PANTRY_IMG}
                alt="চাল, ডাল, তেল ও মসলার সাজানো নমুনা"
                referrerPolicy="no-referrer"
                onError={() => setPantryFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-brand-soft">
                <Store className="w-10 h-10 text-brand" />
              </div>
            )}
          </div>
          <div className="md:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
            <p className="text-xs text-ink-muted mb-2">মাত্র ১ মিনিটে শুরু</p>
            <h2 className="text-2xl sm:text-3xl font-normal text-ink mb-4">
              খাতা-কলমের ঝামেলা শেষ, ব্যবসা থাকুক হাতের মুঠোয়
            </h2>
            <ol className="space-y-2.5 text-sm sm:text-base text-ink-muted">
              <li>১. গুগল অ্যাকাউন্ট দিয়ে সাইন ইন করে দোকানের নাম ও ঠিকানা সেট করুন।</li>
              <li>২. নিজের পণ্য যোগ করুন অথবা এক ক্লিকেই ১০টি সাধারণ মুদি পণ্য আনুন।</li>
              <li>৩. পণ্য ছুঁয়ে দ্রুত বিল তৈরি করুন, স্টক আপনা-আপনি কমে যাবে।</li>
            </ol>
          </div>
        </section>
      </main>

      <footer className="border-t border-line py-6 px-5 sm:px-8 text-center text-xs text-ink-soft">
        মুদি খাতা · বাংলা মুদি দোকানের পিওএস ও হিসাব ব্যবস্থাপনা
      </footer>
    </div>
  );
}
