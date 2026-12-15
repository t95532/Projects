import { APP_NAME } from '@applymate/resume-schema/brand';
import { ButtonLink } from '../components/ui/Button.tsx';
import { Page } from '../components/Page.tsx';

export function NotFoundPage() {
  return (
    <Page title="Page not found" intro={<p>The address you opened does not match any page in {APP_NAME}.</p>}>
      <ButtonLink href="/">Go to the home page</ButtonLink>
    </Page>
  );
}
