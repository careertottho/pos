import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'অপ্রত্যাশিত ত্রুটি হয়েছে।',
    };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'অ্যাপ্লিকেশন লোড করতে সমস্যা হয়েছে। অনুগ্রহ করে পেজটি রিফ্রেশ করুন।';
      if (this.state.errorMessage.includes('Quota exceeded')) {
        friendly = 'আজকের ডাটাবেস কোটা শেষ হয়েছে। আগামীকাল পুনরায় চেষ্টা করুন।';
      } else if (this.state.errorMessage.includes('Missing or insufficient permissions')) {
        friendly = 'এই তথ্যে প্রবেশের অনুমতি নেই। অনুগ্রহ করে পুনরায় সাইন ইন করুন।';
      }

      return (
        <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-surface border border-line rounded-xl p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-danger-soft text-danger flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-semibold text-ink mb-2">দুঃখিত, একটি সমস্যা হয়েছে</h1>
            <p className="text-sm text-ink-muted mb-6 leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-brand text-white text-sm font-medium hover:bg-brand-hover transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>পুনরায় লোড করুন</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
