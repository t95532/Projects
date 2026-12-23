/**
 * On smaller screens the preview opens full-screen in a dialog (focus trapped, Escape closes).
 * The button floats at the bottom-right so it can be reached from anywhere in the long editor (a phone user could
 * not find it once they had scrolled past the top, 2026-12-04). It keeps its place in the keyboard order.
 */
import type { ResumeDocument } from '@applymate/resume-schema';
import { Dialog, DialogTrigger, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { Button } from '../../components/ui/Button.tsx';
import { PreviewPanel } from './PreviewPanel.tsx';
import type { DocumentRenderer } from './renderClient.ts';

export function PreviewDialog(props: { doc: ResumeDocument; renderer: DocumentRenderer; blockingProblems: number }) {
  return (
    <DialogTrigger>
      <Button className="fixed right-4 bottom-4 z-30 shadow-lg">Show preview and download</Button>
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
                <div className="flex min-h-0 flex-1 flex-col overflow-auto p-4">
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
