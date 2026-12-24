import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  override render() {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while loading your studio.';
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string };
        if (parsed.error?.includes('Quota exceeded')) {
          friendly =
            'Daily Firestore quota reached. Quota resets daily at midnight Pacific.';
        } else if (parsed.error?.includes('Missing or insufficient permissions')) {
          friendly = 'You do not have permission to access that cloud resource.';
        }
      } catch {
        // Non-JSON runtime error — keep default friendly copy
      }

      return (
        <div className="min-h-screen bg-light-surface text-light-on-surface dark:bg-dark-surface dark:text-dark-on-surface flex items-center justify-center p-6">
          <div className="max-w-sm w-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[12px] p-6 flex flex-col gap-3 text-center">
            <h1 className="font-headline text-[20px] font-semibold">
              Unable to load REED
            </h1>
            <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-2 min-h-[42px] px-4 py-2 rounded-[4px] bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[14px] font-semibold"
            >
              Reload app
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
