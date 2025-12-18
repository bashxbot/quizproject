import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Settings2, Eye } from 'lucide-react';
import { Header } from '@/components/header';
import { EditorPanel } from '@/components/editor-panel';
import { PreviewPanel, useExportImage, useExportVideo, usePostToInstagram } from '@/components/preview-panel';
import { useQuizStore } from '@/lib/store';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

type MobileTab = 'edit' | 'preview';

export default function QuizGenerator() {
  const previewRef = useRef<HTMLDivElement>(null);
  const exportImage = useExportImage(previewRef);
  const { exportVideo, isExportingVideo } = useExportVideo(previewRef);
  const { postToInstagram, isPostingInstagram, postingProgress, setPostingProgress } = usePostToInstagram(previewRef);
  const isExporting = useQuizStore((state) => state.isGenerating);
  const [mobileTab, setMobileTab] = useState<MobileTab>('edit');
  const { toast } = useToast();

  const handlePostInstagram = async () => {
    try {
      const result = await postToInstagram();
      if (result?.success && result?.link) {
        toast({
          title: 'Posted to Instagram!',
          description: (
            <div className="flex flex-col gap-2">
              <p>{result.message}</p>
              <a 
                href={result.link} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-blue-500 hover:underline font-medium break-all"
                data-testid="link-instagram-post"
              >
                View Post
              </a>
            </div>
          ),
          duration: 10000,
        });
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to post to Instagram';
      const isNotConfigured = errorMsg.includes('not configured');
      
      toast({
        title: isNotConfigured ? 'Instagram Posting Not Set Up' : 'Instagram Posting Failed',
        description: isNotConfigured 
          ? 'Get your Instagram Business Account ID and we can set up automatic posting.' 
          : errorMsg,
        variant: isNotConfigured ? 'default' : 'destructive',
      });
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-background via-background to-accent/20">
      <Header />
      
      <div className="flex flex-1 flex-col lg:flex-row">
        <div className="hidden w-full flex-shrink-0 overflow-y-auto border-r border-border/50 bg-card/20 backdrop-blur-sm lg:block lg:w-[380px] xl:w-[420px]">
          <EditorPanel 
            onExport={exportImage} 
            isExporting={isExporting}
            onExportVideo={exportVideo}
            isExportingVideo={isExportingVideo}
            onPostInstagram={handlePostInstagram}
            isPostingInstagram={isPostingInstagram}
            postingProgress={postingProgress}
          />
        </div>

        <div className="hidden flex-1 overflow-hidden lg:block">
          <PreviewPanel previewRef={previewRef} />
        </div>

        <div className="flex flex-1 flex-col lg:hidden">
          <div className="flex border-b border-border/50">
            <MobileTabButton
              active={mobileTab === 'edit'}
              onClick={() => setMobileTab('edit')}
              icon={<Settings2 className="h-4 w-4" />}
              label="Edit"
              testId="tab-edit"
            />
            <MobileTabButton
              active={mobileTab === 'preview'}
              onClick={() => setMobileTab('preview')}
              icon={<Eye className="h-4 w-4" />}
              label="Preview"
              testId="tab-preview"
            />
          </div>

          <div className="flex-1 overflow-hidden">
            {mobileTab === 'edit' ? (
              <motion.div
                key="edit"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="h-full overflow-y-auto"
              >
                <EditorPanel 
                  onExport={exportImage} 
                  isExporting={isExporting}
                  onExportVideo={exportVideo}
                  isExportingVideo={isExportingVideo}
                  onPostInstagram={handlePostInstagram}
                  isPostingInstagram={isPostingInstagram}
                  postingProgress={postingProgress}
                />
              </motion.div>
            ) : (
              <motion.div
                key="preview"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="h-full"
              >
                <PreviewPanel previewRef={previewRef} />
              </motion.div>
            )}
          </div>
        </div>
      </div>

      <div className="absolute -z-10 inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 h-80 w-80 rounded-full bg-purple-500/10 blur-3xl" />
      </div>
    </div>
  );
}

interface MobileTabButtonProps {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  testId: string;
}

function MobileTabButton({ active, onClick, icon, label, testId }: MobileTabButtonProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'relative flex flex-1 items-center justify-center gap-2 py-3 text-sm font-medium transition-colors',
        active
          ? 'text-primary'
          : 'text-muted-foreground hover:text-foreground'
      )}
      data-testid={testId}
    >
      {icon}
      {label}
      {active && (
        <motion.div
          className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"
          layoutId="mobile-tab-indicator"
          transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
        />
      )}
    </button>
  );
}
