/** On smaller screens the preview opens full-screen in a dialog (focus trapped, Escape closes). */
import type { ResumeDocument } from '@applymate/resume-schema';
import { Dialog, DialogTrigger, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { Button } from '../../components/ui/Button.tsx';
import { PreviewPanel } from './PreviewPanel.tsx';
import type { DocumentRenderer } from './renderClient.ts';

export function PreviewDialog(props: { doc: ResumeDocument; renderer: DocumentRenderer; blockingProblems: number }) {
  return (
    <DialogTrigger>
      <Button variant="secondary" className="self-start">
        Show preview and download
      </Button>
      <ModalOverlay isDismissable className="fixed inset-0 z-40 bg-ink/50">
        <Modal className="h-dvh w-full bg-canvas outline-none">
          <Dialog aria-label="Preview and download" className="flex h-full flex-col outline-none">
            {({ close }) => (
              <>
                <div className="flex items-center justify-between gap-3 border-b border-line-subtle px-4 py-2">
                  <Heading slot="title" className="text-lg font-semibold text-ink">
                    Preview and download
                  </Heading>
                  <Button variant="secondary" onPress={close}>
                    Close
                  </Button>
                </div>
                <div className="min-h-0 flex-1 overflow-auto p-4">
                  <PreviewPanel {...props} />
                </div>
              </>
            )}
          </Dialog>
        </Modal>
      </ModalOverlay>
    </DialogTrigger>
  );
}
