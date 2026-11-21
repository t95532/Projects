import { EmptyState } from '../components/ui/EmptyState.tsx';
import { Page } from '../components/Page.tsx';

export function LibraryPage() {
  return (
    <Page title="My resumes" intro={<p>All resumes you create are saved in this browser and listed here.</p>}>
      <EmptyState title="No resumes yet">
        <p>
          Creating, importing and editing resumes is the next part of ApplyMate AI to be built. When it is ready, your
          resumes will appear here and save automatically as you type.
        </p>
      </EmptyState>
    </Page>
  );
}
